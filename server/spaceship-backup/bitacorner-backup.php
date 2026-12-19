<?php
/**
 * Bitacorner Private Backup Receiver for Spaceship Web Hosting (LiteSpeed / cPanel PHP)
 *
 * Setup (one time):
 * 1. Create a folder OUTSIDE public_html called:  bitacorner-private
 *    Create a file inside it:  bitacorner-private/config.php
 *      <?php
 *      return [
 *        'token' => 'REPLACE_WITH_LONG_RANDOM_SECRET_32_CHARS_OR_MORE',
 *        'storage_dir' => dirname(__DIR__) . '/bitacorner-backups',
 *      ];
 *
 * 2. Upload THIS file to:  public_html/backup-api/bitacorner-backup.php
 *
 * 3. On your Bitacorner backend (.env / Hyperlift / Render), set:
 *      WEBHOST_BACKUP_URL="https://bitacorn.cfd/backup-api/bitacorner-backup.php"
 *      WEBHOST_BACKUP_TOKEN="<same secret token>"
 *
 * Backups are stored strictly OUTSIDE public_html and require Bearer auth on every call.
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function respond(int $status, array $payload): never {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES);
    exit;
}

// Locate private config strictly outside public_html
$configCandidates = [
    dirname(__DIR__, 2) . '/bitacorner-private/config.php',
    dirname(__DIR__, 1) . '/../bitacorner-private/config.php',
];

$config = [];
foreach ($configCandidates as $candidate) {
    if (is_file($candidate) && is_readable($candidate)) {
        $loaded = require $candidate;
        if (is_array($loaded)) {
            $config = $loaded;
            break;
        }
    }
}

$expectedToken = isset($config['token']) && is_string($config['token'])
    ? trim($config['token'])
    : trim((string) (getenv('BITACORNER_BACKUP_TOKEN') ?: ''));

if ($expectedToken === '' || strlen($expectedToken) < 16 || str_starts_with($expectedToken, 'REPLACE_WITH_')) {
    respond(503, ['ok' => false, 'error' => 'Backup receiver token is not configured.']);
}

// Extract Authorization: Bearer <token> (compatible with LiteSpeed & Apache)
$authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
if ($authHeader === '' && function_exists('apache_request_headers')) {
    $headers = apache_request_headers();
    $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? '';
}

if (!preg_match('/^Bearer\s+(\S+)$/i', trim((string) $authHeader), $matches)) {
    respond(401, ['ok' => false, 'error' => 'Missing Bearer token.']);
}

if (!hash_equals($expectedToken, $matches[1])) {
    respond(403, ['ok' => false, 'error' => 'Invalid Bearer token.']);
}

// Resolve and prepare storage directory strictly outside public_html
$storageDir = isset($config['storage_dir']) && is_string($config['storage_dir'])
    ? rtrim($config['storage_dir'], "/\\")
    : dirname(__DIR__, 2) . '/bitacorner-backups';

if (!is_dir($storageDir) && !@mkdir($storageDir, 0750, true)) {
    respond(500, ['ok' => false, 'error' => 'Could not create backup storage folder.']);
}

$realStorage = realpath($storageDir);
if ($realStorage === false || !is_dir($realStorage)) {
    respond(500, ['ok' => false, 'error' => 'Backup storage path is invalid.']);
}

// Drop-in extra safeguard in case storage folder is ever moved under web root
$denyFile = $realStorage . '/.htaccess';
if (!is_file($denyFile)) {
    @file_put_contents($denyFile, "Require all denied\n");
}

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

if ($method === 'GET' || $method === 'HEAD') {
    $requestedVideo = isset($_GET['video']) && is_string($_GET['video']) ? trim($_GET['video']) : '';
    if ($requestedVideo !== '') {
        if (
            str_contains($requestedVideo, '..') ||
            str_contains($requestedVideo, '/') ||
            str_contains($requestedVideo, '\\') ||
            !preg_match('/^[a-zA-Z0-9._-]{1,120}$/', $requestedVideo)
        ) {
            respond(400, ['ok' => false, 'error' => 'Invalid video file name.']);
        }
        $vExt = strtolower(pathinfo($requestedVideo, PATHINFO_EXTENSION));
        $videoExts = ['mp4', 'webm', 'mov', 'm4v', '3gp', 'mkv'];
        if (!in_array($vExt, $videoExts, true)) {
            respond(400, ['ok' => false, 'error' => 'Unsupported video type.']);
        }
        $videosDir = realpath($realStorage . '/videos');
        if ($videosDir === false || !str_starts_with($videosDir, $realStorage . DIRECTORY_SEPARATOR)) {
            respond(404, ['ok' => false, 'error' => 'Video not found.']);
        }
        $filePath = realpath($videosDir . DIRECTORY_SEPARATOR . $requestedVideo);
        if (
            $filePath === false ||
            !is_file($filePath) ||
            !str_starts_with($filePath, $videosDir . DIRECTORY_SEPARATOR)
        ) {
            respond(404, ['ok' => false, 'error' => 'Video not found.']);
        }
        $fileSize = (int) filesize($filePath);
        $mimeMap = [
            'mp4' => 'video/mp4',
            'm4v' => 'video/mp4',
            'webm' => 'video/webm',
            'mov' => 'video/quicktime',
            '3gp' => 'video/3gpp',
            'mkv' => 'video/x-matroska',
        ];
        header('Content-Type: ' . ($mimeMap[$vExt] ?? 'video/mp4'));
        header('Accept-Ranges: bytes');
        header('Content-Disposition: inline');
        header('Cache-Control: public, max-age=3600');

        $range = $_SERVER['HTTP_RANGE'] ?? '';
        if ($range !== '' && preg_match('/^bytes=(\d*)-(\d*)$/', trim($range), $rm)) {
            if ($rm[1] === '' && $rm[2] !== '') {
                $suffix = (int) $rm[2];
                $start = max(0, $fileSize - $suffix);
                $end = $fileSize - 1;
            } else {
                $start = (int) $rm[1];
                $end = $rm[2] === '' ? $fileSize - 1 : min($fileSize - 1, (int) $rm[2]);
            }
            if ($start < 0 || $start >= $fileSize || $end < $start) {
                http_response_code(416);
                header('Content-Range: bytes */' . $fileSize);
                exit;
            }
            $length = $end - $start + 1;
            http_response_code(206);
            header("Content-Range: bytes $start-$end/$fileSize");
            header('Content-Length: ' . $length);
            if ($method === 'HEAD') exit;
            $fh = @fopen($filePath, 'rb');
            if ($fh === false) exit;
            fseek($fh, $start);
            $remaining = $length;
            while ($remaining > 0 && !feof($fh)) {
                $read = fread($fh, min(65536, $remaining));
                if ($read === false) break;
                echo $read;
                $remaining -= strlen($read);
            }
            fclose($fh);
            exit;
        }

        header('Content-Length: ' . $fileSize);
        if ($method === 'HEAD') exit;
        readfile($filePath);
        exit;
    }

    $entries = @scandir($realStorage) ?: [];
    $fileCount = 0;
    foreach ($entries as $entry) {
        if ($entry === '.' || $entry === '..' || $entry === '.htaccess') {
            continue;
        }
        if (is_file($realStorage . '/' . $entry)) {
            $fileCount++;
        }
    }
    $freeBytes = @disk_free_space($realStorage);
    respond(200, [
        'ok' => true,
        'writable' => is_writable($realStorage),
        'fileCount' => $fileCount,
        'freeBytes' => is_numeric($freeBytes) ? (int) $freeBytes : null,
    ]);
}

if ($method !== 'POST') {
    respond(405, ['ok' => false, 'error' => 'Method not allowed.']);
}

$kind = strtolower(trim((string) ($_SERVER['HTTP_X_BITACORNER_KIND'] ?? 'backup_json')));
$rawFileName = trim((string) ($_SERVER['HTTP_X_BITACORNER_FILENAME'] ?? ''));

if (
    $rawFileName === '' ||
    str_contains($rawFileName, '..') ||
    str_contains($rawFileName, '/') ||
    str_contains($rawFileName, '\\') ||
    !preg_match('/^[a-zA-Z0-9._-]{1,120}$/', $rawFileName)
) {
    respond(400, ['ok' => false, 'error' => 'Invalid backup file name.']);
}

$ext = strtolower(pathinfo($rawFileName, PATHINFO_EXTENSION));
$allowedExts = ['json', 'mp4', 'webm', 'mov', 'm4v', '3gp', 'mkv'];
if (!in_array($ext, $allowedExts, true)) {
    respond(400, ['ok' => false, 'error' => 'Unsupported backup file type.']);
}

$subDir = $kind === 'video' ? $realStorage . '/videos' : $realStorage . '/json';
if (!is_dir($subDir) && !@mkdir($subDir, 0750, true)) {
    respond(500, ['ok' => false, 'error' => 'Could not prepare backup subfolder.']);
}
$realSubDir = realpath($subDir);
if ($realSubDir === false || !str_starts_with($realSubDir, $realStorage . DIRECTORY_SEPARATOR)) {
    respond(400, ['ok' => false, 'error' => 'Invalid storage target.']);
}

$maxBytes = $kind === 'video' ? 4 * 1024 * 1024 * 1024 : 25 * 1024 * 1024;
$targetPath = $realSubDir . DIRECTORY_SEPARATOR . $rawFileName;
$tmpPath = $realSubDir . DIRECTORY_SEPARATOR . '.' . $rawFileName . '.' . bin2hex(random_bytes(4)) . '.tmp';

$in = @fopen('php://input', 'rb');
$out = @fopen($tmpPath, 'wb');
if ($in === false || $out === false) {
    if (is_resource($in)) fclose($in);
    if (is_resource($out)) fclose($out);
    @unlink($tmpPath);
    respond(500, ['ok' => false, 'error' => 'Could not open backup file stream.']);
}

$bytesWritten = 0;
while (!feof($in)) {
    $chunk = fread($in, 65536);
    if ($chunk === false) {
        fclose($in);
        fclose($out);
        @unlink($tmpPath);
        respond(500, ['ok' => false, 'error' => 'Stream read error.']);
    }
    $bytesWritten += strlen($chunk);
    if ($bytesWritten > $maxBytes) {
        fclose($in);
        fclose($out);
        @unlink($tmpPath);
        respond(413, ['ok' => false, 'error' => 'Backup file exceeds maximum allowed size.']);
    }
    if (fwrite($out, $chunk) === false) {
        fclose($in);
        fclose($out);
        @unlink($tmpPath);
        respond(500, ['ok' => false, 'error' => 'Disk write error.']);
    }
}

fclose($in);
fclose($out);

if ($bytesWritten === 0) {
    @unlink($tmpPath);
    respond(400, ['ok' => false, 'error' => 'Backup body was empty.']);
}

if (!@rename($tmpPath, $targetPath)) {
    @unlink($tmpPath);
    respond(500, ['ok' => false, 'error' => 'Could not finalize backup file.']);
}

@chmod($targetPath, 0640);

respond(200, [
    'ok' => true,
    'fileName' => $rawFileName,
    'bytes' => $bytesWritten,
    'storedAt' => gmdate('c'),
]);
