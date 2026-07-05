// Mock a minimal browser environment
global.window = {};
global.document = {
  querySelectorAll: function(sel) {
    console.log("querySelectorAll called with:", sel);
    return [];
  },
  getElementById: function(id) {
    console.log("getElementById called with:", id);
    return null;
  }
};
global.navigator = {
  userAgent: 'node'
};

// Try loading the bundle
try {
  require('../react-bundle.js');
  console.log("SUCCESS: Bundle loaded without execution crashes!");
} catch (err) {
  console.error("CRASH: Bundle threw an error during load:", err);
  process.exit(1);
}
