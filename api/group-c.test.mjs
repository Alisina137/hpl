import test from 'node:test';
import assert from 'node:assert/strict';
import {contentGutter,spacing,size,lineHeight,type} from '../mobile/src/theme/tokens.js';
import {responsiveBottomNav} from '../mobile/src/navigation/layout.js';
test('responsive gutters preserve phone spacing and cap tablet content',()=>{assert.equal(contentGutter(320),20);assert.equal(contentGutter(768),32);assert.equal(contentGutter(NaN),spacing.screen);assert.ok(size.touch>=44&&size.input>=52);assert.ok(lineHeight.body>=type.body*1.4)});
test('narrow navigation reserves extra room for wrapping without reducing text',()=>{const normal=responsiveBottomNav(360,5,1),narrow=responsiveBottomNav(280,5,1),large=responsiveBottomNav(320,5,2);assert.equal(normal.itemMinHeight,48);assert.ok(narrow.itemMinHeight>normal.itemMinHeight);assert.equal(narrow.labelSize,normal.labelSize);assert.ok(large.itemMinHeight>=90)});
