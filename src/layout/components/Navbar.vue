<template>
  <div class="navbar" :class="'nav' + navType">
    <div class="navbar-left">
      <div v-if="navType !== NavTypeEnum.TOP" class="hamburger-shell">
        <hamburger
          id="hamburger-container"
          :is-active="appStore.sidebar.opened"
          class="hamburger-container"
          @toggle-click="toggleSideBar"
        />
      </div>
      <router-link v-else-if="showLogo" to="/" class="navtop-logo-shell">
        <img :src="appLogo" class="navtop-logo-icon" alt="logo" />
      </router-link>

      <div class="nav-context">
        <breadcrumb v-if="navType == NavTypeEnum.LEFT" id="breadcrumb-container" class="breadcrumb-container" />
        <top-nav v-if="navType == NavTypeEnum.MIX" id="topmenu-container" class="topmenu-container" />

        <template v-if="navType == NavTypeEnum.TOP">
          <top-bar id="topbar-container" class="topbar-container" />
        </template>
      </div>
    </div>
    <div class="right-menu flex align-center">
      <template v-if="appStore.device !== 'mobile'">
        <search-menu ref="searchMenuRef" />
        <el-tooltip content="搜索" effect="dark" placement="bottom">
          <div class="right-menu-item hover-effect" @click="openSearchMenu">
            <svg-icon class-name="search-icon" icon-class="search" />
          </div>
        </el-tooltip>
        <!-- 消息 -->
        <el-tooltip :content="$t('navbar.message')" effect="dark" placement="bottom">
          <div>
            <el-popover placement="bottom" trigger="click" transition="el-zoom-in-top" :width="300" :persistent="false">
              <template #reference>
                <el-badge :value="noticeStore.unreadCount.value > 0 ? noticeStore.unreadCount.value : ''" :max="99">
                  <div class="right-menu-item hover-effect message-trigger">
                    <svg-icon icon-class="message" />
                  </div>
                </el-badge>
              </template>
              <template #default>
                <notice></notice>
              </template>
            </el-popover>
          </div>
        </el-tooltip>
        <!-- 双角色工作区视图切换（仅同时具备管理员与业务视图权限时展示） -->
        <el-tooltip v-if="isDualRoleAdmin" content="双角色视图切换：快速隔离商家工作台与平台管理菜单" effect="dark" placement="bottom">
          <el-select
            :model-value="workspaceViewStore.mode"
            size="small"
            class="mr-1 !w-28"
            @change="(val: any) => workspaceViewStore.setMode(val)"
          >
            <el-option label="全部菜单" value="all" />
            <el-option label="商家工作台" value="merchant" />
            <el-option label="平台管理" value="admin" />
          </el-select>
        </el-tooltip>

        <!-- Owlview 营销可用额度点胶囊（参照 Pro 积分徽章） -->
        <el-tooltip content="点击前往额度与充值" effect="dark" placement="bottom">
          <div
            class="mr-1 flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors"
            style="border-color: rgba(217, 119, 6, 0.35); background: rgba(245, 158, 11, 0.1); color: var(--app-credit, #d97706)"
            @click="router.push('/mkt-settings/pay')"
          >
            <span>✦</span>
            <span>{{ quotaPoints }} 点</span>
          </div>
        </el-tooltip>

        <!-- 一键明暗主题切换（参照 OwlviewPro） -->
        <el-tooltip :content="settingsStore.dark ? '切换浅色模式' : '切换暗夜模式'" effect="dark" placement="bottom">
          <div class="right-menu-item hover-effect flex items-center justify-center" @click="toggleColorScheme">
            <el-icon :size="18">
              <Sunny v-if="settingsStore.dark" />
              <Moon v-else />
            </el-icon>
          </div>
        </el-tooltip>

        <el-tooltip :content="$t('navbar.full')" effect="dark" placement="bottom">
          <screenfull id="screenfull" class="right-menu-item hover-effect" />
        </el-tooltip>
      </template>
      <div class="avatar-container">
        <el-dropdown class="avatar-dropdown" trigger="click" @command="handleCommand">
          <div class="avatar-wrapper">
            <img :src="userStore.avatar" class="user-avatar" />
            <div class="avatar-meta">
              <span class="avatar-name">{{ displayName }}</span>
              <span class="avatar-role">{{ displayRole }}</span>
            </div>
            <el-icon class="avatar-arrow"><caret-bottom /></el-icon>
          </div>
          <template #dropdown>
            <el-dropdown-menu>
              <router-link to="/user/profile">
                <el-dropdown-item>{{ $t('navbar.personalCenter') }}</el-dropdown-item>
              </router-link>
              <el-dropdown-item v-if="settingsStore.showSettings" command="setLayout">
                <span>{{ $t('navbar.layoutSetting') }}</span>
              </el-dropdown-item>
              <el-dropdown-item command="help">
                <span>帮助与反馈</span>
              </el-dropdown-item>
              <el-dropdown-item divided command="logout">
                <span>{{ $t('navbar.logout') }}</span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>

    <el-dialog v-model="helpVisible" title="帮助中心与问题反馈" width="600px" append-to-body>
      <div class="space-y-4 text-sm leading-6">
        <div>
          <div class="font-semibold">1. 什么是 item_id？不填能不能出片？</div>
          <div class="text-xs opacity-75">
            item_id 是抖音小店/团购挂小黄车的商品主键。未填写时完全可以先上传商品图生成 AI 成片与导出素材包，后续再补填。
          </div>
        </div>
        <div>
          <div class="font-semibold">2. 额度点怎么扣费？出片失败会退点吗？</div>
          <div class="text-xs opacity-75">
            提交耗点任务前先报价并冻结对应额度点，成功转实扣；若上游模型失败或渲染超时，系统 100% 自动原路退回冻结额度点。
          </div>
        </div>
        <div>
          <div class="font-semibold">3. 官方接口申请期间如何完成发布闭环？</div>
          <div class="text-xs opacity-75">
            点击「直发并挂小黄车」会自动触发降级指引：导出素材包 → 平台发布后点「标记已发」→ 手动挂车后点「标记已挂车」→ 在发布详情手动录入播放/成交数据，即可在看板和商品效果页复盘 ROI。
          </div>
        </div>
        <div class="rounded bg-slate-50 p-3 text-xs">
          遇到问题？请联系专属运营顾问，或在反馈时附上您的<strong>租户 ID、任务编号与报错截图</strong>以便快速定位。
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import type { ElMessageBoxOptions } from 'element-plus';
import { CaretBottom, Moon, Sunny } from '@element-plus/icons-vue';
import { pagePublishJobs } from '@/api/mkt/publish';
import { getQuotaSummary } from '@/api/mkt/quota';
import appLogo from '@/assets/logo/logo.png';
import { NavTypeEnum } from '@/enums/NavTypeEnum';
import tab from '@/plugins/tab';
import router from '@/router';
import { useAppStore } from '@/store/modules/app';
import { useNoticeStore } from '@/store/modules/notice';
import { useSettingsStore } from '@/store/modules/settings';
import { useUserStore } from '@/store/modules/user';
import { useWorkspaceViewStore } from '@/store/modules/workspaceView';
import notice from './notice/index.vue';
import TopBar from './TopBar/index.vue';
import SearchMenu from './TopBar/search.vue';

const appStore = useAppStore();
const userStore = useUserStore();
const settingsStore = useSettingsStore();
const rawNoticeStore = useNoticeStore();
const noticeStore = storeToRefs(rawNoticeStore);
const workspaceViewStore = useWorkspaceViewStore();

const isDualRoleAdmin = computed(() => {
  const roles = userStore.roles || [];
  return roles.includes('superadmin') || roles.includes('admin') || roles.includes('mkt_admin');
});

const navType = computed(() => settingsStore.navType);
const showLogo = computed(() => settingsStore.sidebarLogo);
const displayName = computed(() => userStore.nickname || '管理员');
const displayRole = computed(() => {
  const roles = userStore.roles || [];
  if (roles.includes('superadmin') || roles.includes('admin')) return '超级管理员';
  if (roles.includes('mkt_admin')) return '运营管理员';
  if (roles.includes('mkt_merchant') || roles.includes('merchant')) return '商家账号';
  if (roles.includes('mkt_viewer') || roles.includes('viewer')) return '只读访客';
  return roles[0] && roles[0] !== 'ROLE_DEFAULT' ? roles[0] : '工作台成员';
});
const quotaPoints = ref(0);

const toggleColorScheme = () => {
  settingsStore.dark = !settingsStore.dark;
};

onMounted(async () => {
  try {
    const [res, pubRes] = await Promise.all([
      getQuotaSummary(),
      pagePublishJobs({ pageNum: 1, pageSize: 30 }).catch(() => null)
    ]);
    const points = res.data?.availablePoints ?? 0;
    quotaPoints.value = points;
    const nowStr = new Date().toLocaleTimeString('zh-CN', { hour12: false });

    if (points < 50) {
      rawNoticeStore.addNotice({
        messageId: 'mkt-quota-low',
        title: '额度余额不足预警',
        category: 'notice',
        type: 'warning',
        source: 'mkt-quota',
        read: false,
        message: `当前可用额度仅剩 ${points} 点（低于 50 点），请及时充值以免影响出片`,
        path: '/mkt-settings/pay',
        timestamp: Date.now(),
        time: nowStr
      });
    }

    const jobs = pubRes?.data?.rows ?? [];
    const failedJobs = jobs.filter((j) => j.status === 'failed' || j.cartStatus === 'failed');
    if (failedJobs.length > 0) {
      rawNoticeStore.addNotice({
        messageId: 'mkt-publish-failed',
        title: '发布/挂车异常处理提醒',
        category: 'notice',
        type: 'error',
        source: 'mkt-publish',
        read: false,
        message: `有 ${failedJobs.length} 条发布或挂车任务失败（最近 #${failedJobs[0].id}），请前往发布中心处理`,
        path: '/mkt/publish',
        timestamp: Date.now() - 1000,
        time: nowStr
      });
    }

    const todoJobs = jobs.filter(
      (j) => j.status === 'pending_api' || j.status === 'exported' || (j.status === 'published' && j.cartStatus === 'pending')
    );
    if (todoJobs.length > 0) {
      rawNoticeStore.addNotice({
        messageId: 'mkt-publish-todo',
        title: '待手动发布 / 待挂车提醒',
        category: 'notice',
        type: 'info',
        source: 'mkt-publish',
        read: false,
        message: `当前有 ${todoJobs.length} 条降级发布任务待完成标记或回填效果数据`,
        path: '/mkt/publish',
        timestamp: Date.now() - 2000,
        time: nowStr
      });
    }
  } catch {
    quotaPoints.value = 0;
  }
});

// 搜索菜单
const searchMenuRef = ref<InstanceType<typeof SearchMenu>>();

const openSearchMenu = () => {
  searchMenuRef.value?.openSearch();
};

const toggleSideBar = () => {
  appStore.toggleSideBar(false);
};

const logout = async () => {
  await ElMessageBox.confirm('确定注销并退出系统吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  } as ElMessageBoxOptions);
  userStore.logout().then(() => {
    router.replace({
      path: '/login',
      query: {
        redirect: encodeURIComponent(router.currentRoute.value.fullPath || '/')
      }
    });
    tab.closeAllPage();
  });
};

const emits = defineEmits(['setLayout']);
const setLayout = () => {
  emits('setLayout');
};

// 帮助与反馈：从首页移入头像菜单，避免首页堆砌入口
const helpVisible = ref(false);
const openHelp = () => {
  helpVisible.value = true;
};
// 定义Command方法对象 通过key直接调用方法
const commandMap: { [key: string]: any } = {
  setLayout,
  logout,
  help: openHelp
};
const handleCommand = (command: string) => {
  // 判断是否存在该方法
  if (commandMap[command]) {
    commandMap[command]();
  }
};
</script>

<style lang="scss" scoped>
.navbar.navtop {
  .nav-context {
    flex: 1;
  }

  .navtop-logo-shell {
    width: 48px;
    height: 40px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-right: 12px;
    flex-shrink: 0;
    border-radius: 14px;
    border: 1px solid var(--app-surface-border);
    background: var(--app-surface-bg);
    box-shadow: var(--app-shadow-sm);
    transition:
      transform 0.2s ease,
      border-color 0.2s ease,
      box-shadow 0.2s ease;

    &:hover {
      transform: translateY(-1px);
      border-color: rgba(64, 158, 255, 0.22);
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.76),
        0 10px 22px rgba(15, 23, 42, 0.08);
    }
  }

  .navtop-logo-icon {
    width: 32px;
    height: 32px;
    display: block;
    border-radius: 11px;
  }

  .topbar-container {
    flex: 1;
    min-width: 0;
    margin-left: 0;
    padding: 4px 8px;
    border-radius: var(--app-radius-base);
    background: var(--app-surface-bg);
    border: 1px solid var(--app-surface-border);
    box-shadow: var(--app-shadow-sm);
  }
}

:deep(.el-select .el-input__wrapper) {
  height: 30px;
}

:deep(.el-badge__content.is-fixed) {
  top: 8px;
  right: 6px;
}

:deep(.el-badge) {
  display: inline-flex;
  align-items: center;
}

:deep(.el-dropdown) {
  outline: none;
}

.flex {
  display: flex;
}

.align-center {
  align-items: center;
}

.navbar {
  min-height: 52px;
  overflow: hidden;
  position: relative;
  background: var(--app-navbar-bg);
  border: 1px solid var(--app-navbar-border);
  box-shadow: var(--app-navbar-shadow);
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-radius: var(--app-radius-base);
  padding: 6px 12px;
  box-sizing: border-box;

  .navbar-left {
    display: flex;
    align-items: center;
    min-width: 0;
    gap: 10px;
    flex: 1;
  }

  .hamburger-shell {
    width: 36px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 12px;
    background: transparent;
    color: var(--app-accent-strong);
    flex-shrink: 0;
    border: 1px solid var(--app-surface-border);
  }

  .hamburger-container {
    line-height: 32px;
    height: 100%;
    cursor: pointer;
    transition: background 0.3s;
    -webkit-tap-highlight-color: transparent;
    display: flex;
    align-items: center;
    flex-shrink: 0;
    justify-content: center;

    &:hover {
      background: transparent;
    }
  }

  .nav-context {
    min-width: 0;
    flex: 1 1 auto;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 0;
  }

  .breadcrumb-container {
    flex-shrink: 0;
  }

  .topmenu-container {
    position: static;
    min-width: 0;
  }

  .topbar-container {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    overflow: hidden;
    margin-left: 8px;
  }

  .right-menu {
    height: 100%;
    line-height: 1;
    display: flex;
    align-items: center;
    gap: 6px;
    margin-left: auto;
    flex-wrap: nowrap;

    &:focus {
      outline: none;
    }

    > * {
      flex-shrink: 0;
    }

    .right-menu-item {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      font-size: 16px;
      color: var(--app-text-muted);
      border-radius: 12px;
      vertical-align: text-bottom;
      background: transparent;
      border: 1px solid transparent;
      flex-shrink: 0;

      :deep(.svg-icon),
      :deep(svg),
      :deep(.el-icon) {
        width: 16px;
        height: 16px;
        font-size: 16px;
        display: block;
      }

      &.hover-effect {
        cursor: pointer;
        transition:
          background 0.3s,
          color 0.3s;

        &:hover {
          background: var(--app-accent-soft);
          color: var(--app-accent-strong);
          border-color: rgba(64, 158, 255, 0.16);
        }
      }
    }

    .message-trigger {
      display: inline-flex;
    }

    .avatar-container {
      margin-left: 6px;
      margin-right: 0;
      flex-shrink: 0;

      .avatar-dropdown {
        display: block;
        width: auto;
        height: auto;
        border: none;
        background: transparent;
      }

      .avatar-wrapper {
        position: relative;
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 4px 8px 4px 4px;
        border-radius: var(--app-radius-base);
        background: var(--app-surface-bg);
        border: 1px solid var(--app-surface-border);
        min-width: 0;
        cursor: pointer;
        transition:
          background 0.3s,
          border-color 0.3s;

        &:hover {
          background: var(--app-accent-soft);
          border-color: rgba(64, 158, 255, 0.16);
        }

        .user-avatar {
          cursor: pointer;
          width: 28px;
          height: 28px;
          border-radius: 12px;
          object-fit: cover;
          box-shadow: none;
        }

        .avatar-meta {
          display: flex;
          flex-direction: column;
          min-width: 0;
          gap: 2px;
        }

        .avatar-name {
          max-width: 88px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          color: var(--app-text-title);
          font-size: 12px;
          font-weight: 600;
        }

        .avatar-role {
          color: var(--app-text-muted);
          font-size: 11px;
        }

        .avatar-arrow {
          color: var(--app-text-muted);
          font-size: 12px;
          flex-shrink: 0;
        }
      }
    }
  }
}

html.dark {
  .navbar.navtop .navtop-logo-shell {
    background: #161616;
    border-color: rgba(255, 255, 255, 0.08);
    box-shadow: none;
  }

  .navbar.navtop .topbar-container {
    background: #141414;
    border-color: rgba(255, 255, 255, 0.08);
    box-shadow: none;
  }

  .navbar .right-menu .right-menu-item,
  .navbar .right-menu .avatar-wrapper {
    background: #161616;
    border-color: rgba(255, 255, 255, 0.08);

    &:hover {
      background: #222222;
      border-color: rgba(255, 255, 255, 0.14);
      color: #ffffff;
    }
  }
}
</style>
