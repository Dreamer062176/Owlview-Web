import { defineStore } from 'pinia';
import { ref } from 'vue';

export type WorkspaceViewMode = 'all' | 'merchant' | 'admin';

const STORAGE_KEY = 'mkt_workspace_view_mode';

export const useWorkspaceViewStore = defineStore('workspaceView', () => {
  const saved = (localStorage.getItem(STORAGE_KEY) as WorkspaceViewMode | null) || 'all';
  const mode = ref<WorkspaceViewMode>(['all', 'merchant', 'admin'].includes(saved) ? saved : 'all');

  const setMode = (next: WorkspaceViewMode) => {
    mode.value = next;
    localStorage.setItem(STORAGE_KEY, next);
  };

  return { mode, setMode };
});
