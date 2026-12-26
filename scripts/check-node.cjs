// Explains how to get Node 24. npm 12 runs this before installing. Older npm versions stop even
// earlier, because of "engine-strict" in .npmrc, and show their own EBADENGINE message.
// Written in old syntax so that old Node versions can run it.
var major = Number(process.versions.node.split('.')[0]);
if (major < 24) {
  console.error('\nMoney Tracker needs Node 24 or newer. You are using ' + process.version + '.');
  console.error('Run:  nvm install 24   and then   nvm use 24\n');
  process.exit(1);
}
