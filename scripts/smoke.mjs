/** @module workmarkdown/smoke — exercise the actual Vite bundle in an isolated browser. */
import assert from 'node:assert/strict';
import {preview} from 'vite';
import {chromium} from 'playwright-core';
const server=await preview({preview:{host:'127.0.0.1',port:5279,strictPort:true}});
const browser=await chromium.launch({channel:'chrome'});
try {
  const page=await browser.newPage({locale:'zh-TW'});
  page.setDefaultTimeout(4500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    if(new URL(route.request().url()).origin==='http://127.0.0.1:5279') return route.continue();
    errors.push(route.request().url());return route.abort();
  });
  await page.goto('http://127.0.0.1:5279');
  const text='# One\n\n- [ ] real\n\n| A | B |\n|---|---|\n| a | z |\n\n## Two\n\n$x^2$\n\n```mermaid\nflowchart LR\nA --> B\n```\n\n![x](https://example.org/a)\n\n<script>alert(1)</script>';
  await page.locator('input[type=file]').setInputFiles({name:'demo.md',mimeType:'text/markdown',buffer:Buffer.from(text)});
  await page.locator('article math').waitFor();
  await page.locator('article svg').waitFor();
  assert.equal(await page.locator('article img,article script').count(),0);
  assert.equal(await page.locator('textarea').isVisible(),false);
  await page.getByRole('button',{name:'分割'}).click();
  await page.locator('textarea').waitFor();
  await page.locator('nav button').nth(0).click();
  await page.locator('aside button').nth(1).click();
  const source=page.locator('textarea');
  assert.equal(await source.evaluate(el=>el.selectionStart),text.indexOf('## Two'));
  await page.locator('nav button').nth(1).click();
  await page.locator('aside input').check();
  assert.match(await source.inputValue(),/\[x\] real/);
  await page.locator('nav button').nth(2).click();
  const form=page.locator('aside form').nth(3);
  await form.locator('input').fill('changed');
  await form.locator('button').click();
  assert.match(await source.inputValue(),/\| a \| changed \|/);
  const [file]=await Promise.all([page.waitForEvent('download'),page.getByText('匯出 HTML').click()]);
  assert.equal(file.suggestedFilename(),'demo.html');
  assert.match(await page.locator('footer').innerText(),/未儲存/);
  assert.deepEqual(errors,[]);
  console.log('Chrome: open, TOC, task, cell, math, flowchart, offline export passed');
} finally {await browser.close();server.httpServer.close();}
