const { execSync } = require('child_process');

console.log('Installation des dépendances Chart.js...');
try {
  execSync('npm install chart.js', { stdio: 'inherit' });
  console.log('Chart.js installé avec succès');
} catch (error) {
  console.error('Erreur lors de l'installation de Chart.js: ' + error.message);
}