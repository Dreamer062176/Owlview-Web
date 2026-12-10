import { message } from 'ant-design-vue';
import { ref } from 'vue';
import { uploadOss } from '@/api/system/oss';

/**
 * 自由创作共用的 OSS 上传：只接受 OSS 地址，不抓取任意外链。
 */
export const useOssUpload = () => {
  const uploading = ref(false);

  const upload = async (file: Blob): Promise<string> => {
    uploading.value = true;
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await uploadOss(fd);
      const url = res.data?.url ?? '';
      if (!url) {
        message.error('上传失败，请重试');
      }
      return url;
    } finally {
      uploading.value = false;
    }
  };

  return { uploading, upload };
};
