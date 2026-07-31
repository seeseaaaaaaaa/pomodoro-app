const e = require('electron');
console.log('type:', typeof e);
console.log('process.type:', process.type);
if (typeof e === 'string') process.exit(1);
const { app } = e;
app.whenReady().then(() => app.quit());
