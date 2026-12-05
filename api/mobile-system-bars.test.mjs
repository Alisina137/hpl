import test from 'node:test';
import assert from 'node:assert/strict';
import {androidBarPadding,ANDROID_NAV_CLEARANCE} from '../mobile/src/theme/system-bars.js';
import {spacing,size,compactFontSize} from '../mobile/src/theme/tokens.js';
test('OTA-safe Android screen frame reserves system bar space',()=>{
 assert.deepEqual(androidBarPadding(24),{top:24,bottom:56});
 assert.deepEqual(androidBarPadding(37.4),{top:38,bottom:56});
 for(const input of [undefined,0,-2,NaN,Infinity])assert.equal(androidBarPadding(input).top,24);
 assert.ok(ANDROID_NAV_CLEARANCE>=48);
 assert.deepEqual(androidBarPadding(24,true),{top:24,bottom:0});
 assert.equal(androidBarPadding(24,false).bottom,56);
 assert.ok(spacing.screen>=20&&spacing.card>=20&&spacing.screenBottom>=24&&size.touch>=44);
});

test('mobile typography is modestly compact without shrinking small labels or touch targets',()=>{
 for(const [original,expected] of [[11,11],[12,12],[13,12],[14,12],[15,13],[16,14],[19,17],[26,23],[28,25],[32,28]])assert.equal(compactFontSize(original),expected);
 assert.equal(compactFontSize(undefined),undefined);
 assert.ok(size.touch>=44&&size.button>=48&&size.input>=52);
});
