<template>
  <div class="auth-card" :class="{ 'is-stage-dark': darkStage }">
    <div v-if="showHeader" class="card-head">
      <h2 class="card-title">{{ activeMode === 'login' ? '登录' : `加入 ${brandTitle}` }}</h2>
      <button
        v-if="closable"
        type="button"
        class="close-btn"
        aria-label="关闭（Esc）"
        title="关闭（Esc）"
        @click="emit('close')"
      >
        ×
      </button>
    </div>

    <p v-if="carryIdea" class="carry-banner">
      <span class="carry-spark">✦</span>
      <span class="carry-text">登录后继续：{{ carryIdea }}</span>
    </p>

    <div v-if="allowRegister" class="mode-tabs">
      <button
        type="button"
        class="mode-tab"
        :class="{ active: activeMode === 'login' }"
        @click="switchMode('login')"
      >
        登录
      </button>
      <button
        type="button"
        class="mode-tab"
        :class="{ active: activeMode === 'register' }"
        @click="switchMode('register')"
      >
        注册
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
        <div class="meta-right">
          <button type="button" class="meta-link" @click="forgotDialogVisible = true">忘记密码？</button>
          <button type="button" class="wechat-mini" :title="$t('login.social.wechat')" @click="doSocialLogin('wechat')">
            <svg-icon icon-class="wechat" />
            <span>微信登录</span>
          </button>
        </div>
      </div>

      <el-form-item class="submit-row">
        <button type="button" class="stage-submit-btn" :disabled="loading" @click="handleLogin">
          <span v-if="!loading">{{ $t('login.login') }} →</span>
          <span v-else>{{ $t('login.logging') }}</span>
        </button>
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

      <el-form-item class="submit-row">
        <button type="button" class="stage-submit-btn" :disabled="loading" @click="handleRegister">
          <span v-if="!loading">{{ $t('register.register') }} →</span>
          <span v-else>{{ $t('register.registering') }}</span>
        </button>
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
    darkStage?: boolean;
    closable?: boolean;
    showHeader?: boolean;
    allowRegister?: boolean;
    brandTitleOverride?: string;
    redirectPath?: string;
    carryIdea?: string;
  }>(),
  {
    initialMode: 'login',
    darkStage: true,
    closable: false,
    showHeader: true,
    allowRegister: true,
    brandTitleOverride: '',
    redirectPath: '/mkt-workbench/home',
    carryIdea: ''
  }
);

const emit = defineEmits<{
  (e: 'success'): void;
  (e: 'close'): void;
  (e: 'mode-change', mode: 'login' | 'register'): void;
}>();

const defaultTitle = import.meta.env.VITE_APP_TITLE || 'Owlview 营销';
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
  emit('mode-change', mode);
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
      const target = props.redirectPath && props.redirectPath !== '/' ? props.redirectPath : '/mkt-workbench/home';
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
      emit('mode-change', 'login');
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
  color: #f4f4f5;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.card-title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: #fafafa;
}

.close-btn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: rgba(255, 255, 255, 0.62);
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
  display: grid;
  place-items: center;
  transition: background 0.16s ease, color 0.16s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.1);
    color: #ffffff;
  }
}

.carry-banner {
  margin: 0 0 14px;
  padding: 9px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.78);
  font-size: 12.5px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.carry-spark {
  color: #f5a640;
  flex-shrink: 0;
}

.carry-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mode-tabs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
  padding: 4px;
  margin-bottom: 18px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.07);
}

.mode-tab {
  height: 34px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: rgba(255, 255, 255, 0.6);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;

  &.active {
    background: rgba(255, 255, 255, 0.16);
    color: #ffffff;
    font-weight: 600;
  }
}

.auth-form :deep(.el-form-item) {
  margin-bottom: 14px;
}

.auth-form :deep(.el-input__wrapper) {
  min-height: 44px;
  padding: 0 14px;
  border-radius: 999px;
  background-color: rgba(255, 255, 255, 0.08);
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.12) inset;
  transition: box-shadow 0.18s ease, background-color 0.18s ease;
}

.auth-form :deep(.el-input__wrapper.is-focus) {
  background-color: rgba(255, 255, 255, 0.11);
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.34) inset;
}

.auth-form :deep(.el-input__inner) {
  color: #fafafa;
  font-size: 14px;

  &::placeholder {
    color: rgba(255, 255, 255, 0.45);
  }
}

.auth-form :deep(.el-input__prefix),
.auth-form :deep(.el-input__suffix) {
  color: rgba(255, 255, 255, 0.55);
}

.auth-form .input-icon {
  width: 14px;
  height: 14px;
}

.captcha-row {
  :deep(.el-form-item__content) {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 114px;
    gap: 10px;
  }
}

.login-code {
  height: 44px;
  border-radius: 999px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.92);

  img {
    cursor: pointer;
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.form-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 2px 0 18px;
}

.form-meta :deep(.el-checkbox__label) {
  color: rgba(255, 255, 255, 0.65);
  font-size: 12.5px;
}

.form-meta :deep(.el-checkbox__inner) {
  background-color: transparent;
  border-color: rgba(255, 255, 255, 0.28);
}

.form-meta :deep(.el-checkbox__input.is-checked .el-checkbox__inner) {
  background-color: #fafafa;
  border-color: #fafafa;

  &::after {
    border-color: #111113;
  }
}

.meta-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.meta-link,
.wechat-mini {
  border: none;
  background: transparent;
  color: rgba(255, 255, 255, 0.62);
  font-size: 12px;
  cursor: pointer;
  padding: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: color 0.16s ease;

  &:hover {
    color: #ffffff;
  }
}

.submit-row {
  margin-bottom: 0 !important;
}

.stage-submit-btn {
  width: 100%;
  height: 44px;
  border: none;
  border-radius: 999px;
  background: #fafafa;
  color: #111113;
  font-size: 14.5px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.16s ease, transform 0.14s ease;

  &:hover:not(:disabled) {
    opacity: 0.92;
  }

  &:active:not(:disabled) {
    transform: scale(0.99);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
}
</style>
