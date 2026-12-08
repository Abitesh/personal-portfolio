'use client';
import {useSyncExternalStore} from 'react';
import {resolveSource} from './about-source';
const emptySubscription=()=>()=>{};
const localSnapshot=()=>process.env.NEXT_PUBLIC_DAY3_REVIEW==='1'&&location.hostname==='127.0.0.1'&&['3000','3100','3200'].includes(location.port);
export function useSource(source:string|undefined){const local=useSyncExternalStore(emptySubscription,localSnapshot,()=>false);return resolveSource(source,local);}
export function localSource(source:string|undefined){return resolveSource(source,localSnapshot());}
