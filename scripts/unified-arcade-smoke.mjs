import {suite} from './cabinet-smoke.mjs'
await suite(true)
await import('./live-climb-smoke.mjs')
