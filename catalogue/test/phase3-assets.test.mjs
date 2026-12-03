import {test} from 'node:test';
import assert from 'node:assert/strict';
import {collectAssetSources} from '../phase3/assets.mjs';
test('genuine encoded-space photography is packaged once with its literal source path',()=>{
 const assets=collectAssetSources(['<img src="assets/custom%20sets/CUSTOM-SETS/spider-man-custom.png">','url(assets/custom sets/CUSTOM-SETS/spider-man-custom.png)'],[{images:[{imageUrl:'assets/products/work/WORK-002/herowork2.jpg'}]}]);
 assert.deepEqual([...assets],['assets/custom sets/CUSTOM-SETS/spider-man-custom.png','assets/products/work/WORK-002/herowork2.jpg']);
 assert.throws(()=>collectAssetSources(['assets/../../outside.png'],[]),/Unsafe/);
});
