import { createElement, lazy } from 'react';
import { LegacyPage, type LegacyModule } from '../components/layout/LegacyPage';

/* 옛 화면 스크립트를 그대로 옮겨 담은 화면 — 화면에 들어갈 때 스크립트와 모양(css)을 함께 불러옵니다 */
function legacy(slug: string, load: () => Promise<LegacyModule>, styles: () => Promise<unknown>[], money = false) {
  return lazy(async () => {
    const [mod] = await Promise.all([load(), ...styles()]);
    return { default: () => createElement(LegacyPage, { slug, mod, money }) };
  });
}

const moneyCss = () => import('../styles/legacy/money.css');

export const legacyPages = {
  inbox: legacy('inbox', () => import('../features/legacy/pages/inbox.js'), () => [import('../styles/legacy/inbox.css')]),
  quote: legacy('quote', () => import('../features/legacy/pages/quote.js'), () => [import('../styles/legacy/quote.css')]),
  proposal: legacy('proposal', () => import('../features/legacy/pages/proposal.js'), () => [import('../styles/legacy/proposal.css')]),
  contract: legacy('contract', () => import('../features/legacy/pages/contract.js'), () => [import('../styles/legacy/contract.css')]),
  money: legacy('money', () => import('../features/legacy/pages/money.js'), () => [moneyCss()], true),
  cash: legacy('cash', () => import('../features/legacy/pages/cash.js'), () => [moneyCss()], true),
  receive: legacy('receive', () => import('../features/legacy/pages/receive.js'), () => [moneyCss()], true),
  pl: legacy('pl', () => import('../features/legacy/pages/pl.js'), () => [moneyCss()], true),
  bs: legacy('bs', () => import('../features/legacy/pages/bs.js'), () => [moneyCss()], true),
  vat: legacy('vat', () => import('../features/legacy/pages/vat.js'), () => [moneyCss()], true),
  asset: legacy('asset', () => import('../features/legacy/pages/asset.js'), () => [moneyCss(), import('../styles/legacy/asset.css')], true),
};
