module.exports = {
  apps: [
    {
      name: "color-backend",
      cwd: "/var/www/colorEnglish/backend",
      script: "dist/main.js",
      node_args: "--env-file=/var/www/colorEnglish/backend/.env.prod",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_restarts: 10,
      restart_delay: 3000,
      env: {
        NODE_ENV: "production",
      },
    },
    {
      name: "color-frontend",
      cwd: "/var/www/colorEnglish/frontend",
      script: "/var/www/colorEnglish/node_modules/next/dist/bin/next",
      args: "start -p 3001",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_restarts: 10,
      env: {
        NODE_ENV: "production",
        PORT: "3001",
      },
    },
  ],
};
