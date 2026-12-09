<template>
  <div class="auth-card" :class="{ 'is-modal': modal }">
    <div class="title-box">
      <div>
        <p class="eyebrow">{{ brandTitle }} · {{ activeMode === 'login' ? 'Sign In' : 'Register' }}</p>
        <h3 class="title">{{ activeMode === 'login' ? title : '创建账号' }}</h3>
        <p class="subtitle">
          {{ activeMode === 'login' ? '登录进入营销创作与发布工作台。' : '注册新账号，立即体验 AI 电商短视频创作闭环。' }}
        </p>
      </div>
      <lang-select v-if="!modal" />
    </div>

    <div v-if="allowRegister" class="mode-tabs">
      <button
        type="button"
        class="mode-tab"
        :class="{ active: activeMode === 'login' }"
        @click="switchMode('login')"
      >
        账号登录
      </button>
      <button
        type="button"
        class="mode-tab"
        :class="{ active: activeMode === 'register' }"
        @click="switchMode('register')"
      >
        免费注册
      </button>
    </div>

    <!-- 登录表单 -->
    <el-form
      v-if="activeMode === 'login'"
      ref="loginRef"
      :model="loginForm"
      :rules="loginRules"
      class="auth-form"
    >
      <el-form-item prop="username">
        <el-input
          v-model="loginForm.username"
          type="text"
          size="large"
          auto-complete="off"
          :placeholder="$t('login.username')"
        >
          <template #prefix><svg-icon icon-class="user" class="el-input__icon input-icon" /></template>
        </el-input>
      </el-form-item>

      <el-form-item prop="password">
        <el-input
          v-model="loginForm.password"
          type="password"
          size="large"
          show-password
          auto-complete="off"
          :placeholder="$t('login.password')"
          @keyup.enter="handleLogin"
        >
          <template #prefix><svg-icon icon-class="password" class="el-input__icon input-icon" /></template>
        </el-input>
      </el-form-item>

      <el-form-item v-if="captchaEnabled" prop="code" class="captcha-row">
        <el-input
          v-model="loginForm.code"
          size="large"
          auto-complete="off"
          :placeholder="$t('login.code')"
          @keyup.enter="handleLogin"
        >
          <template #prefix><svg-icon icon-class="validCode" class="el-input__icon input-icon" /></template>
        </el-input>
        <div class="login-code">
          <img :src="codeUrl" class="login-code-img" alt="验证码" @click="getCode" />
        </div>
      </el-form-item>

      <div class="form-meta">
        <el-checkbox v-model="loginForm.rememberMe">{{ $t('login.rememberPassword') }}</el-checkbox>
        <div class="flex items-center gap-3">
          <a class="link-type cursor-pointer text-xs" @click="forgotDialogVisible = true">忘记密码？</a>
          <a v-if="allowRegister" class="link-type cursor-pointer text-xs" @click="switchMode('register')">
            {{ $t('login.switchRegisterPage') }}
          </a>
        </div>
      </div>

      <div class="social-panel">
        <span class="social-label">快捷登录</span>
        <div class="social-actions">
          <el-button circle :title="$t('login.social.wechat')" @click="doSocialLogin('wechat')">
            <svg-icon icon-class="wechat" />
          </el-button>
        </div>
      </div>

      <el-form-item class="submit-row">
        <el-button :loading="loading" size="large" type="primary" class="submit-button" @click.prevent="handleLogin">
          <span v-if="!loading">{{ $t('login.login') }}</span>
          <span v-else>{{ $t('login.logging') }}</span>
        </el-button>
      </el-form-item>
    </el-form>

    <!-- 注册表单 -->
    <el-form
      v-else
      ref="registerRef"
      :model="registerForm"
      :rules="registerRules"
      class="auth-form"
    >
      <el-form-item prop="username">
        <el-input
          v-model="registerForm.username"
          type="text"
          size="large"
          auto-complete="off"
          :placeholder="$t('register.username')"
        >
          <template #prefix><svg-icon icon-class="user" class="el-input__icon input-icon" /></template>
        </el-input>
      </el-form-item>

      <el-form-item prop="password">
        <el-input
          v-model="registerForm.password"
          type="password"
          size="large"
          show-password
          auto-complete="off"
          :placeholder="$t('register.password')"
          @keyup.enter="handleRegister"
        >
          <template #prefix><svg-icon icon-class="password" class="el-input__icon input-icon" /></template>
        </el-input>
      </el-form-item>

      <el-form-item prop="confirmPassword">
        <el-input
          v-model="registerForm.confirmPassword"
          type="password"
          size="large"
          show-password
          auto-complete="off"
          :placeholder="$t('register.confirmPassword')"
          @keyup.enter="handleRegister"
        >
          <template #prefix><svg-icon icon-class="password" class="el-input__icon input-icon" /></template>
        </el-input>
      </el-form-item>

      <el-form-item v-if="captchaEnabled" prop="code" class="captcha-row">
        <el-input
          v-model="registerForm.code"
          size="large"
          auto-complete="off"
          :placeholder="$t('register.code')"
          @keyup.enter="handleRegister"
        >
          <template #prefix><svg-icon icon-class="validCode" class="el-input__icon input-icon" /></template>
        </el-input>
        <div class="login-code">
          <img :src="codeUrl" class="login-code-img" alt="验证码" @click="getCode" />
        </div>
      </el-form-item>

      <div class="form-meta">
        <span class="text-xs text-gray-400">注册成功后可直接切换到登录进入工作台</span>
        <a class="link-type cursor-pointer text-xs" @click="switchMode('login')">已有账号？去登录</a>
      </div>

      <el-form-item class="submit-row">
        <el-button
          :loading="loading"
          size="large"
          type="primary"
          class="submit-button"
          @click.prevent="handleRegister"
        >
          <span v-if="!loading">{{ $t('register.register') }}</span>
          <span v-else>{{ $t('register.registering') }}</span>
        </el-button>
      </el-form-item>
    </el-form>

    <el-dialog v-model="forgotDialogVisible" title="找回密码指引" width="420px" append-to-body>
      <div class="space-y-2 text-sm leading-6">
        <p>当前版本暂未开通短信自助重置密码通道，您可通过以下方式恢复账号：</p>
        <p>1. <strong>团队成员</strong>：请联系您的团队拥有者在后台重置密码。</p>
        <p>2. <strong>个人 / 拥有者账号</strong>：请联系平台客服或系统管理员核验注册账号后协助重置。</p>
      </div>
      <template #footer>
        <el-button type="primary" @click="forgotDialogVisible = false">我知道了</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { to } from 'await-to-js';
import { ElMessage } from 'element-plus';
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { getCodeImg, register as registerApi } from '@/api/login';
import { authRouterUrl } from '@/api/system/social/auth';
import type { LoginData, RegisterForm } from '@/api/types';
import { HttpStatus } from '@/enums/RespEnum';
import { useUserStore } from '@/store/modules/user';

const props = withDefaults(
  defineProps<{
    initialMode?: 'login' | 'register';
    modal?: boolean;
    allowRegister?: boolean;
    brandTitleOverride?: string;
    redirectPath?: string;
  }>(),
  {
    initialMode: 'login',
    modal: false,
    allowRegister: true,
    brandTitleOverride: '',
    redirectPath: '/mkt/home'
  }
);

const emit = defineEmits<{
  (e: 'success'): void;
}>();

const defaultTitle = import.meta.env.VITE_APP_TITLE || 'Owlview 营销';
const title = computed(() => props.brandTitleOverride || defaultTitle);
const brandTitle = computed(() => props.brandTitleOverride || import.meta.env.VITE_APP_LOGO_TITLE || defaultTitle);

const userStore = useUserStore();
const router = useRouter();
const { t } = useI18n();

const activeMode = ref<'login' | 'register'>(props.initialMode);
watch(
  () => props.initialMode,
  (val) => {
    activeMode.value = val;
  }
);

const loginRef = ref<ElFormInstance>();
const registerRef = ref<ElFormInstance>();
const codeUrl = ref('');
const loading = ref(false);
const captchaEnabled = ref(true);
const forgotDialogVisible = ref(false);

const loginForm = ref<LoginData>({
  username: import.meta.env.DEV ? 'admin' : '',
  password: import.meta.env.DEV ? 'admin123' : '',
  rememberMe: false,
  code: '',
  uuid: ''
} as LoginData);

const registerForm = ref<RegisterForm>({
  username: '',
  password: '',
  confirmPassword: '',
  code: '',
  uuid: '',
  userType: 'sys_user'
});

const equalToPassword = (_rule: any, value: string, callback: any) => {
  if (registerForm.value.password !== value) {
    callback(new Error(t('register.rule.confirmPassword.equalToPassword')));
  } else {
    callback();
  }
};

const loginRules: ElFormRules = {
  username: [{ required: true, trigger: 'blur', message: t('login.rule.username.required') }],
  password: [{ required: true, trigger: 'blur', message: t('login.rule.password.required') }],
  code: [{ required: true, trigger: 'change', message: t('login.rule.code.required') }]
};

const registerRules: ElFormRules = {
  username: [
    { required: true, trigger: 'blur', message: t('register.rule.username.required') },
    { min: 2, max: 20, message: t('register.rule.username.length', { min: 2, max: 20 }), trigger: 'blur' }
  ],
  password: [
    { required: true, trigger: 'blur', message: t('register.rule.password.required') },
    { min: 5, max: 20, message: t('register.rule.password.length', { min: 5, max: 20 }), trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, trigger: 'blur', message: t('register.rule.confirmPassword.required') },
    { required: true, validator: equalToPassword, trigger: 'blur' }
  ],
  code: [{ required: true, trigger: 'change', message: t('register.rule.code.required') }]
};

const getCode = async () => {
  try {
    const res = await getCodeImg();
    const { data } = res;
    captchaEnabled.value = data.captchaEnabled === undefined ? true : data.captchaEnabled;
    if (captchaEnabled.value) {
      loginForm.value.code = '';
      registerForm.value.code = '';
      codeUrl.value = 'data:image/gif;base64,' + data.img;
      loginForm.value.uuid = data.uuid;
      registerForm.value.uuid = data.uuid;
    }
  } catch {
    // ignore transient captcha error
  }
};

const switchMode = (mode: 'login' | 'register') => {
  if (activeMode.value === mode) return;
  activeMode.value = mode;
  void getCode();
};

const handleLogin = () => {
  loginRef.value?.validate(async (valid: boolean) => {
    if (!valid) return;
    loading.value = true;
    if (loginForm.value.rememberMe) {
      localStorage.setItem('username', String(loginForm.value.username));
      localStorage.setItem('rememberMe', String(loginForm.value.rememberMe));
    } else {
      localStorage.removeItem('username');
      localStorage.removeItem('rememberMe');
    }
    localStorage.removeItem('password');
    const [err] = await to(userStore.login(loginForm.value));
    if (!err) {
      loading.value = false;
      emit('success');
      const target = props.redirectPath && props.redirectPath !== '/' ? props.redirectPath : '/mkt/home';
      await router.push(target);
    } else {
      loading.value = false;
      if (captchaEnabled.value) {
        await getCode();
      }
    }
  });
};

const handleRegister = () => {
  registerRef.value?.validate(async (valid: boolean) => {
    if (!valid) return;
    loading.value = true;
    const [err] = await to(registerApi(registerForm.value));
    loading.value = false;
    if (!err) {
      ElMessage.success('注册成功，请登录进入工作台');
      loginForm.value.username = registerForm.value.username;
      loginForm.value.password = registerForm.value.password;
      activeMode.value = 'login';
      await getCode();
    } else if (captchaEnabled.value) {
      await getCode();
    }
  });
};

const doSocialLogin = (type: string) => {
  authRouterUrl(type).then((res: any) => {
    if (res.code === HttpStatus.SUCCESS) {
      window.location.href = res.data;
    } else {
      ElMessage.error(res.msg);
    }
  });
};

const loadSavedLogin = () => {
  const username = localStorage.getItem('username');
  const rememberMe = localStorage.getItem('rememberMe');
  localStorage.removeItem('password');
  loginForm.value = {
    username: username === null ? String(loginForm.value.username) : username,
    password: username === null ? String(loginForm.value.password) : '',
    rememberMe: rememberMe === 'true'
  } as LoginData;
};

onMounted(() => {
  void getCode();
  loadSavedLogin();
});
</script>

<style lang="scss" scoped>
.auth-card {
  width: 100%;
  padding: 34px 30px 26px;
  border-radius: 28px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow: 0 30px 80px rgba(2, 8, 23, 0.36);
  backdrop-filter: blur(20px);
  background: var(--app-surface-bg, rgba(255, 255, 255, 0.96));
}

.auth-card.is-modal {
  padding: 6px 4px 4px;
  border: none;
  border-radius: 0;
  box-shadow: none;
  backdrop-filter: none;
  background: transparent;
}

.title-box {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 20px;

  .eyebrow {
    margin: 0 0 6px;
    color: var(--app-accent-strong, #2563eb);
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .title {
    margin: 0;
    color: var(--app-text-title, #0f172a);
    font-weight: 700;
    font-size: 28px;
    letter-spacing: -0.03em;
  }

  .subtitle {
    margin: 6px 0 0;
    color: var(--app-text-muted, #64748b);
    font-size: 13.5px;
    line-height: 1.65;
  }

  :deep(.lang-select--style) {
    line-height: 0;
    color: var(--app-text-muted);
    padding: 10px;
    border-radius: 14px;
    background: var(--app-elevated-soft-bg);
    border: 1px solid var(--app-surface-border);
  }
}

.mode-tabs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  padding: 4px;
  margin-bottom: 18px;
  border-radius: 14px;
  background: var(--app-elevated-soft-bg, rgba(148, 163, 184, 0.14));
  border: 1px solid var(--app-surface-border, rgba(148, 163, 184, 0.2));
}

.mode-tab {
  height: 36px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: var(--app-text-muted, #64748b);
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;

  &.active {
    background: var(--el-bg-color, #ffffff);
    color: var(--app-text-title, #0f172a);
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
  }
}

.auth-form .el-input {
  height: 46px;
}

.auth-form .input-icon {
  height: 44px;
  width: 14px;
  margin-left: 0;
}

.captcha-row {
  :deep(.el-form-item__content) {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 122px;
    gap: 12px;
  }
}

.form-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: -2px 0 16px;
}

.social-panel {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 16px;
  margin-bottom: 18px;
  border-radius: 18px;
  background: var(--app-elevated-soft-bg);
  border: 1px solid var(--app-surface-border);
}

.social-label {
  color: var(--app-text-muted);
  font-size: 13px;
  font-weight: 600;
}

.social-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.submit-row {
  margin-bottom: 0;
}

.submit-button {
  width: 100%;
  height: 48px;
  border-radius: 16px;
  box-shadow: 0 18px 34px rgba(53, 109, 255, 0.22);
}

.auth-form :deep(.el-input__wrapper) {
  min-height: 46px;
  background-color: var(--el-bg-color);
  border-radius: 14px;
  box-shadow: 0 0 0 1px var(--app-surface-border) inset;
}

.auth-form :deep(.el-input__wrapper.is-focus) {
  box-shadow:
    0 0 0 1px rgba(53, 109, 255, 0.26) inset,
    0 0 0 4px rgba(53, 109, 255, 0.12);
}

.login-code {
  height: 46px;
  box-sizing: border-box;
  border-radius: 14px;
  overflow: hidden;
  background: var(--el-bg-color);
  border: 1px solid var(--app-surface-border);

  img {
    cursor: pointer;
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

@media (max-width: 640px) {
  .auth-card:not(.is-modal) {
    padding: 24px 18px 20px;
  }

  .captcha-row :deep(.el-form-item__content) {
    grid-template-columns: 1fr;
  }
}
</style>
