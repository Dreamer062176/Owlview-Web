<template>
  <div class="showcase-stage" :class="{ 'is-framed': framed }">
    <div class="stage-ambient" aria-hidden="true" />

    <div v-if="player.count.value > 0" class="stage-layers" aria-hidden="true">
      <div
        v-for="(item, idx) in player.items.value"
        v-show="roleOf(idx) !== null"
        :key="item.id"
        class="stage-layer"
        :class="[`role-${roleOf(idx)}`, { 'is-image': item.mediaType === 'image', 'no-motion': player.reducedMotion.value }]"
        :style="{ zIndex: zIndexOf(idx), opacity: roleOf(idx) === 'next' ? 0 : 1 }"
      >
        <img
          v-if="item.mediaType === 'image' && !failedImages[String(item.id)]"
          :src="item.mediaUrl"
          alt=""
          draggable="false"
          class="stage-media stage-image"
          :class="{ 'is-zooming': roleOf(idx) === 'current' && !player.paused.value && !player.reducedMotion.value }"
          @error="failedImages[String(item.id)] = true"
        />

        <template v-else-if="item.mediaType === 'video'">
          <img
            v-if="item.posterUrl && !failedPosters[String(item.id)]"
            :src="item.posterUrl"
            alt=""
            draggable="false"
            class="stage-media"
            @error="failedPosters[String(item.id)] = true"
          />
          <video
            v-if="player.playVideo.value && !failedVideos[String(item.id)] && roleOf(idx) !== 'prev'"
            :ref="(el) => bindVideoRef(item.id, el as HTMLVideoElement | null)"
            :src="item.mediaUrl"
            muted
            loop
            playsinline
            preload="auto"
            class="stage-media stage-video"
            :class="{ 'is-ready': readyVideos[String(item.id)] }"
            @loadedmetadata="(e) => handleLoadedMetadata(e, item.startSec)"
            @playing="handlePlaying(item.id, roleOf(idx) === 'current')"
            @error="handleVideoError(item.id, roleOf(idx) === 'current')"
          />
        </template>
      </div>
    </div>

    <div class="stage-scrim" :class="{ 'is-strong': strongScrim }" aria-hidden="true" />
  </div>
</template>

<script setup lang="ts">
import { reactive, watch } from 'vue';
import type { LandingShowcasePlayer } from './useLandingShowcase';

const props = withDefaults(
  defineProps<{
    player: LandingShowcasePlayer;
    framed?: boolean;
    strongScrim?: boolean;
  }>(),
  {
    framed: false,
    strongScrim: false
  }
);

type LayerRole = 'current' | 'prev' | 'next' | null;

const videoEls = new Map<string, HTMLVideoElement>();
const readyVideos = reactive<Record<string, boolean>>({});
const failedVideos = reactive<Record<string, boolean>>({});
const failedPosters = reactive<Record<string, boolean>>({});
const failedImages = reactive<Record<string, boolean>>({});

const roleOf = (idx: number): LayerRole => {
  if (idx === props.player.index.value) return 'current';
  if (props.player.prevIndex.value !== null && idx === props.player.prevIndex.value) return 'prev';
  if (props.player.nextIdx.value !== null && idx === props.player.nextIdx.value) return 'next';
  return null;
};

const zIndexOf = (idx: number): number => {
  const role = roleOf(idx);
  if (role === 'current') return 3;
  if (role === 'prev') return 2;
  return 1;
};

const bindVideoRef = (id: string | number, el: HTMLVideoElement | null) => {
  const key = String(id);
  if (el) {
    videoEls.set(key, el);
  } else {
    videoEls.delete(key);
  }
};

const handleLoadedMetadata = (event: Event, startSec: number) => {
  const video = event.currentTarget as HTMLVideoElement | null;
  if (video && startSec > 0) {
    try {
      video.currentTime = startSec;
    } catch {
      // ignore seek error before metadata ready
    }
  }
};

const handlePlaying = (id: string | number, isCurrent: boolean) => {
  readyVideos[String(id)] = true;
  if (isCurrent) {
    props.player.settle(id);
  }
};

const handleVideoError = (id: string | number, isCurrent: boolean) => {
  failedVideos[String(id)] = true;
  if (isCurrent) {
    props.player.settle(id);
  }
};

const syncVideoPlayback = () => {
  const cur = props.player.current.value;
  const shouldPlay =
    props.player.playVideo.value && !props.player.paused.value && !props.player.hidden.value;

  videoEls.forEach((video, key) => {
    const isCurrent = cur && String(cur.id) === key && cur.mediaType === 'video' && !failedVideos[key];
    if (isCurrent && shouldPlay) {
      if (cur.startSec > 0 && video.readyState > 0 && video.currentTime < cur.startSec) {
        try {
          video.currentTime = cur.startSec;
        } catch {
          // ignore
        }
      }
      void video.play().catch(() => undefined);
    } else {
      try {
        video.pause();
      } catch {
        // ignore
      }
    }
  });
};

watch(
  () => [
    props.player.index.value,
    props.player.paused.value,
    props.player.hidden.value,
    props.player.playVideo.value,
    props.player.count.value
  ],
  () => {
    syncVideoPlayback();
  },
  { flush: 'post' }
);
</script>

<style lang="scss" scoped>
.showcase-stage {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background:
    radial-gradient(circle at 12% 12%, rgba(53, 109, 255, 0.24), transparent 28%),
    radial-gradient(circle at 88% 18%, rgba(14, 165, 233, 0.2), transparent 28%),
    linear-gradient(135deg, #071120 0%, #0f1b33 42%, #15345f 100%);
}

.showcase-stage.is-framed {
  border-radius: inherit;
}

.stage-ambient {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 70% 60% at 72% 28%, rgba(56, 189, 248, 0.16), transparent 70%),
    radial-gradient(ellipse 60% 60% at 18% 85%, rgba(59, 130, 246, 0.18), transparent 70%);
}

.stage-layers {
  position: absolute;
  inset: 0;
}

.stage-layer {
  position: absolute;
  inset: 0;
  transition: opacity 0.9s ease;
}

.stage-layer.no-motion {
  transition-duration: 0.2s;
}

.stage-media {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.stage-video {
  opacity: 0;
  transition: opacity 0.25s ease;
}

.stage-video.is-ready {
  opacity: 1;
}

.stage-image {
  transform: scale(1);
  transition: transform 9s ease-out;
}

.stage-image.is-zooming {
  transform: scale(1.06);
}

.stage-scrim {
  position: absolute;
  inset: 0;
  z-index: 5;
  pointer-events: none;
  background:
    linear-gradient(180deg, rgba(6, 13, 26, 0.62) 0%, rgba(6, 13, 26, 0.26) 36%, rgba(6, 13, 26, 0.45) 72%, rgba(6, 13, 26, 0.84) 100%),
    radial-gradient(ellipse 65% 55% at 50% 48%, rgba(6, 13, 26, 0.2), rgba(6, 13, 26, 0.52) 100%);
}

.stage-scrim.is-strong {
  background:
    linear-gradient(180deg, rgba(6, 13, 26, 0.7) 0%, rgba(6, 13, 26, 0.4) 40%, rgba(6, 13, 26, 0.86) 100%),
    radial-gradient(ellipse 60% 50% at 50% 45%, rgba(6, 13, 26, 0.28), rgba(6, 13, 26, 0.62) 100%);
}
</style>
