# Bitacorner Backup Storage on Spaceship Web Hosting

1. Open **cPanel → File Manager** on Spaceship Web Hosting.
2. **Outside `public_html`**, create a folder named `bitacorner-private` and add `config.php`:
   ```php
   <?php
   return [
     'token' => 'PASTE_A_LONG_RANDOM_SECRET_HERE',
     'storage_dir' => dirname(__DIR__) . '/bitacorner-backups',
   ];
   ```
3. Inside **`public_html/backup-api/`**, upload `bitacorner-backup.php`.
4. On your Bitacorner backend (Hyperlift / Render `.env`), set:
   ```env
   WEBHOST_BACKUP_URL="https://bitacorn.cfd/backup-api/bitacorner-backup.php"
   WEBHOST_BACKUP_TOKEN="PASTE_THE_SAME_SECRET_HERE"
   ```
   (Optional) To allow both Google admin emails, keep:
   ```env
   ADMIN_NOTIFICATION_EMAIL="muyimbwad3@gmail.com,muyimbwad3gmail.com@bitacorn.cfd"
   ```
5. In Bitacorner → **Account → Workspace / Google Drive**, click **Test Spaceship Storage** and **Back Up to Spaceship**.
