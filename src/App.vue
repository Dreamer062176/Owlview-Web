<template>
  <a-config-provider :locale="zhCN" :theme="antdTheme">
    <el-config-provider :locale="appStore.locale" :size="appStore.size">
      <router-view />
    </el-config-provider>
  </a-config-provider>
</template>

<script setup lang="ts">
import { theme } from 'ant-design-vue';
import zhCN from 'ant-design-vue/es/locale/zh_CN';
import { useAppStore } from '@/store/modules/app';
import { useSettingsStore } from '@/store/modules/settings';
import { handleThemeStyle } from '@/utils/theme';

const appStore = useAppStore();
const settingsStore = useSettingsStore();

const antdTheme = computed(() =>
  settingsStore.dark
    ? {
        algorithm: theme.darkAlgorithm,
        token: {
          colorPrimary: '#f59e0b',
          colorInfo: '#f59e0b',
          colorBgBase: '#0a0a0a',
          colorBgLayout: '#0a0a0a',
          colorBgContainer: '#141414',
          colorBgElevated: '#1c1c1c',
          colorFillAlter: '#181818',
          colorFillSecondary: '#1f1f1f',
          colorBorder: 'rgba(255, 255, 255, 0.1)',
          colorBorderSecondary: 'rgba(255, 255, 255, 0.07)',
          colorText: '#f5f5f5',
          colorTextSecondary: '#a3a3a3',
          colorTextTertiary: '#737373',
          borderRadius: 12,
          fontFamily: "'Inter', 'PingFang SC', 'Microsoft YaHei', sans-serif"
        },
        components: {
          Button: {
            borderRadius: 8,
            primaryColor: '#0a0a0a',
            defaultBg: '#1c1c1c',
            defaultBorderColor: 'rgba(255, 255, 255, 0.1)',
            defaultColor: '#e5e5e5'
          },
          Card: {
            colorBgContainer: '#141414',
            colorBorderSecondary: 'rgba(255, 255, 255, 0.07)'
          },
          Table: {
            colorBgContainer: '#141414',
            headerBg: '#181818',
            headerColor: '#a3a3a3',
            rowHoverBg: '#1d1d1d',
            borderColor: 'rgba(255, 255, 255, 0.07)'
          },
          Input: {
            borderRadius: 8,
            colorBgContainer: '#181818',
            activeBorderColor: 'rgba(245, 158, 11, 0.55)',
            hoverBorderColor: 'rgba(255, 255, 255, 0.2)'
          },
          Select: {
            borderRadius: 8,
            colorBgContainer: '#181818',
            colorBgElevated: '#1c1c1c',
            optionSelectedBg: 'rgba(245, 158, 11, 0.14)'
          },
          Segmented: {
            trackBg: '#141414',
            itemSelectedBg: '#242424',
            itemSelectedColor: '#ffffff',
            itemColor: '#a3a3a3',
            itemHoverColor: '#ffffff'
          },
          Modal: {
            contentBg: '#141414',
            headerBg: '#141414'
          },
          Drawer: {
            colorBgElevated: '#141414'
          }
        }
      }
    : {
        algorithm: theme.defaultAlgorithm,
        components: {
          Button: { borderRadius: 8 },
          Input: { borderRadius: 8 },
          InputNumber: { borderRadius: 8 },
          Select: { borderRadius: 8 },
          Tag: { borderRadius: 6 }
        },
        token: {
          colorPrimary: '#1677ff',
          borderRadius: 12,
          fontFamily: "'Inter', 'PingFang SC', 'Microsoft YaHei', sans-serif"
        }
      }
);

onMounted(() => {
  nextTick(() => {
    handleThemeStyle(settingsStore.theme);
  });
});
</script>
