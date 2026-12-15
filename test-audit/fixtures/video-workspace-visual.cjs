'use strict';
const assert=require('node:assert/strict');
module.exports=function restore(css){for(const [before,after] of require('./video-workspace-visual.json').slice().reverse()){assert.equal(css.split(after).length,2,'approved visual migration');css=css.replace(after,before);}return css;};
