import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/* 환경변수가 없으면 null — 그때 화면은 localStorage 저장소로 동작합니다 */
export const supabase = url && key ? createClient(url, key) : null;
