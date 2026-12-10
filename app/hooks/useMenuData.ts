'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabase';
import type { MenuItem, MenuVariantGroup, VariantGroup, VariantOption } from '../types';

/** Menu + varian (data master). */
export function useMenuData() {
  const [menuList, setMenuList] = useState<MenuItem[]>([]);
  const [variantGroups, setVariantGroups] = useState<VariantGroup[]>([]);
  const [variantOptions, setVariantOptions] = useState<VariantOption[]>([]);
  const [menuVariantGroups, setMenuVariantGroups] = useState<MenuVariantGroup[]>([]);

  const refresh = useCallback(async () => {
    const [m, g, o, mv] = await Promise.all([
      supabase.from('menus').select('*'),
      supabase.from('variant_groups').select('*').order('created_at'),
      supabase.from('variant_options').select('*').order('created_at'),
      supabase.from('menu_variant_groups').select('*'),
    ]);
    if (m.data) setMenuList(m.data);
    if (g.data) setVariantGroups(g.data);
    if (o.data) setVariantOptions(o.data);
    if (mv.data) setMenuVariantGroups(mv.data);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return {
    menuList, setMenuList,
    variantGroups, setVariantGroups,
    variantOptions, setVariantOptions,
    menuVariantGroups, setMenuVariantGroups,
    refresh,
  };
}
export type MenuData = ReturnType<typeof useMenuData>;
