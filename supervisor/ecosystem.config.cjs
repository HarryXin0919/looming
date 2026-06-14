// pm2 process file for an always-on Looming loop (cross-platform, incl. Windows).
//   npm i -g pm2
//   pm2 start supervisor/ecosystem.config.cjs
//   pm2 logs looming        # follow logs
//   pm2 save && pm2 startup  # survive reboots
//
// Edit cwd and the run flags for your project. Claude Code must already be logged in.
module.exports = {
  apps: [
    {
      name: 'looming',
      script: 'looming',
      args: 'run --max-cost 5 --delay 10',
      cwd: process.env.LOOMING_PROJECT || '.',
      autorestart: true,
      restart_delay: 15000,
      // Looming traps SIGINT/SIGTERM and exits cleanly after the current iteration.
      kill_timeout: 300000,
      max_memory_restart: '500M',
    },
  ],
};
