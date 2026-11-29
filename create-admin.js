const { runAdminCli } = require('./utils/adminSetup');

runAdminCli()
    .then(() => process.exit(0))
    .catch((err) => {
        console.error('Erreur:', err.message);
        process.exit(1);
    });
