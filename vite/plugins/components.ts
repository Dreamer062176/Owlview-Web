import Components from 'unplugin-vue-components/vite';
import { AntDesignVueResolver, ElementPlusResolver } from 'unplugin-vue-components/resolvers';
import { resolve } from 'path';

export default () => {
  return Components({
    resolvers: [
      // 自动导入 antd 组件。antd 4.x 的样式由 CSS-in-JS 在运行时注入，
      // 不需要按组件再引一遍样式文件，所以 importStyle 关掉。
      AntDesignVueResolver({
        importStyle: false
      }),
      // 自动导入 Element Plus 组件
      ElementPlusResolver({
        importStyle: false
      })
    ],
    dts: resolve(import.meta.dirname, '../../src/types/components.d.ts')
  });
};
