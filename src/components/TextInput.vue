<script setup>
import { ref, watch, onMounted, onUnmounted, onActivated, nextTick, computed } from 'vue';
import { useTextInputStore } from '../stores/textInput';
import { useLearningStore } from '../stores/learning';
import { useRouter } from 'vue-router';
import { storeToRefs } from 'pinia';
import gifs from '../services/gifLoader.js';
import TaskTree from './TaskTree.vue';

defineOptions({
  name: 'TextInput'
});

const textInputStore = useTextInputStore();
const learningStore = useLearningStore();
const router = useRouter();
const { languageMode, isInputActive } = storeToRefs(textInputStore);

const goBackToTest = () => {
  router.push('/learning');
};

const modelValue = ref(textInputStore.text);
const textParts = ref([]);
const processedTextContainer = ref(null);
const textInputRef = ref(null);
const percentageOption = ref('20'); // Default to 20%
const exactWordCount = ref(null);
const totalWordCount = ref(0);
const hoveredGif = ref(null);
const isHovering = ref(false);
const isCtrlKeyPressed = ref(false);
const currentlyHoveredGif = ref(null);
const showTaskTree = computed(() => learningStore.isLoaded && learningStore.tasks.length > 0);

const emit = defineEmits(['update:modelValue']);

onActivated(() => {
  modelValue.value = textInputStore.text;
  textInputStore.setInputActive(true);
  nextTick(() => {
    if (textInputRef.value) {
      textInputRef.value.focus();
    }
  });
});

watch(modelValue, (newValue) => {
  emit('update:modelValue', newValue);
  textInputStore.setText(newValue); // Save text to store
  let words;
  if (languageMode.value === 'chinese') {
    words = newValue.match(/[\u4e00-\u9fa5]/g);
  } else {
    words = newValue.match(/\b\w+\b/g);
  }
  totalWordCount.value = words ? words.length : 0;
});

watch(
  () => learningStore.currentTask?.id,
  (newId, oldId) => {
    if (!newId || newId === oldId) return;
    textInputStore.toggleFirstLetters(false);
    textParts.value = [];
    modelValue.value = textInputStore.text;
    if (textInputStore.showFirstLetters) {
      showFirstLetters();
    }
  },
  { immediate: true }
);

watch(percentageOption, (newValue) => {
  if (newValue !== null) {
    if (exactWordCount.value !== null) {
        exactWordCount.value = null;
    }
  }
});

watch(exactWordCount, (newValue) => {
  if (newValue !== null && newValue !== '') {
    if (percentageOption.value !== null) {
        percentageOption.value = null;
    }
  } else {
    if (percentageOption.value === null) {
        percentageOption.value = '100';
    }
  }
});

const getRandomPaddedElement = () => {
  const isGif = Math.random() > 0.5; // 50% chance to use a GIF
  if (isGif) {
    const randomIndex = Math.floor(Math.random() * gifs.length);
    return { type: 'gif', value: gifs[randomIndex].url };
  } else {
    const start = 0x1F600;
    const end = 0x1F64F;
    const codePoint = Math.floor(Math.random() * (end - start + 1)) + start;
    return { type: 'emoji', value: String.fromCodePoint(codePoint) };
  }
};

const revealPart = (part) => {
  if (part.isHidden) {
    part.revealed = true;
  }
};

const revealAll = () => {
  const selection = window.getSelection();
  if (selection.rangeCount > 0) {
    const range = selection.getRangeAt(0);
    const spans = processedTextContainer.value.querySelectorAll('span.word-container');
    
    spans.forEach((span) => {
      const partIndex = span.dataset.index;
      if (partIndex !== undefined) {
        const part = textParts.value[partIndex];
        if (part && part.isHidden && range.intersectsNode(span)) {
          part.revealed = true;
        }
      }
    });
  }
};

const showFirstLetters = () => {
  textInputStore.processText(textInputStore.text);
  textInputStore.toggleFirstLetters(true);
  const text = textInputStore.text;
  if (!text) {
    textParts.value = [];
    return;
  }

  let parts, wordsOnly;

  if (languageMode.value === 'chinese') {
    parts = text.split(/([\u4e00-\u9fa5])/g).filter(Boolean);
    wordsOnly = parts.filter(part => /[\u4e00-\u9fa5]/.test(part));
  } else {
    parts = text.split(/(\b\w+\b|\s+)/g).filter(Boolean);
    wordsOnly = parts.filter(part => /\b\w+\b/.test(part));
  }

  totalWordCount.value = wordsOnly.length;

  if (wordsOnly.length === 0) {
    textParts.value = [{ original: text, processed: text, isWord: false, isHidden: false, revealed: false }];
    return;
  }

  let targetCount;
  if (exactWordCount.value !== null && exactWordCount.value >= 0) {
    targetCount = Math.min(exactWordCount.value, wordsOnly.length);
  } else {
    targetCount = Math.round((wordsOnly.length * parseInt(percentageOption.value)) / 100);
  }

  const indicesToTransform = [];
  const allWordIndices = Array.from({ length: wordsOnly.length }, (_, i) => i);

  for (let i = allWordIndices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [allWordIndices[i], allWordIndices[j]] = [allWordIndices[j], allWordIndices[i]];
  }

  for (let i = 0; i < targetCount; i++) {
    indicesToTransform.push(allWordIndices[i]);
  }

  let wordCounter = 0;
  textParts.value = parts.map(part => {
    const isWord = (languageMode.value === 'chinese')
      ? /[\u4e00-\u9fa5]/.test(part)
      : /\b\w+\b/.test(part);

    if (isWord) {
      const isHidden = indicesToTransform.includes(wordCounter);
      wordCounter++;
      if (isHidden) {
        const paddedElement = getRandomPaddedElement();
        return {
          original: part,
          processed: paddedElement,
          isWord: true,
          isHidden: isHidden,
          revealed: false,
        };
      } else {
          return {
            original: part,
            processed: part,
            isWord: true,
            isHidden: false,
            revealed: false,
          };
      }
    } else {
      return { original: part, processed: part, isWord: false, isHidden: false, revealed: false };
    }
  });

  const hintContent = textParts.value.map(p => {
    if (p.isHidden) {
      return p.processed.type === 'emoji' ? p.processed.value : '🖼️';
    }
    return p.original;
  }).join('');
  textInputStore.setFirstLettersContent(hintContent);
};

const handleGifMouseOver = (gifUrl) => {
  currentlyHoveredGif.value = gifUrl;
  if (isCtrlKeyPressed.value) {
    hoveredGif.value = gifUrl;
    isHovering.value = true;
  }
};

const handleGifMouseOut = () => {
  currentlyHoveredGif.value = null;
  isHovering.value = false;
  hoveredGif.value = null;
};

const handleKeyDown = (e) => {
  if (e.key === 'Control') {
    isCtrlKeyPressed.value = true;
    if (currentlyHoveredGif.value) {
      hoveredGif.value = currentlyHoveredGif.value;
      isHovering.value = true;
    }
  }

  if (e.altKey && e.key.toLowerCase() === 's') {
    e.preventDefault();
    showFirstLetters();
  }

  if (e.altKey && e.key.toLowerCase() === 'f' && learningStore.isLoaded) {
    e.preventDefault();
    goBackToTest();
  }
};

const handleKeyUp = (e) => {
  if (e.key === 'Control') {
    isCtrlKeyPressed.value = false;
    isHovering.value = false;
    hoveredGif.value = null;
  }
};

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown);
  window.removeEventListener('keyup', handleKeyUp);
});
</script>

<template>
  <div class="text-input-container page-content" :class="{ 'has-task-tree': showTaskTree }">
    <TaskTree />
    <div class="text-input-area">
      <div class="textarea-wrapper">
        <textarea v-if="isInputActive" class="text-input" placeholder="Enter your text here..." v-model="modelValue" ref="textInputRef"></textarea>
        <div v-else class="text-input-placeholder" @click="textInputStore.setInputActive(true)">
          <p>Click to edit original text</p>
        </div>
      </div>

      <div class="layout-wrapper">
        <div class="gif-preview-container">
          <div v-if="isHovering" class="gif-preview">
            <img :src="hoveredGif" alt="GIF Preview" />
          </div>
        </div>
        <div class="controls">
          <div class="control-group">
            <label for="percentage-select">Percentage of words:</label>
            <select id="percentage-select" v-model="percentageOption" class="percentage-select">
              <option value="20">20%</option>
              <option value="40">40%</option>
              <option value="60">60%</option>
              <option value="80">80%</option>
              <option value="100">100%</option>
            </select>
          </div>

          <div class="control-group">
            <label for="exact-count">Exact words:</label>
            <input type="number" id="exact-count" v-model.number="exactWordCount" class="exact-count-input" min="0" :max="totalWordCount">
          </div>

          <div class="control-group">
            <p>Total words: {{ totalWordCount }}</p>
          </div>

          <div class="control-group">
            <label>Language Mode:</label>
            <div>
              <input type="radio" id="english-mode" value="english" name="language-mode" :checked="languageMode === 'english'" @change="textInputStore.setLanguageMode('english')">
              <label for="english-mode">English</label>
            </div>
            <div>
              <input type="radio" id="chinese-mode" value="chinese" name="language-mode" :checked="languageMode === 'chinese'" @change="textInputStore.setLanguageMode('chinese')">
              <label for="chinese-mode">Chinese</label>
            </div>
          </div>

          <button @click="showFirstLetters" class="first-letters-button">Show First Letters</button>
          <button v-if="learningStore.isLoaded" @click="goBackToTest" class="back-to-test-btn">Ready to Test</button>
        </div>
      </div>

      <div v-if="textInputStore.showFirstLetters" class="processed-output" @mouseup="revealAll">
        <p ref="processedTextContainer">
          <template v-for="(part, index) in textParts" :key="index">
            <span v-if="part.isWord && part.isHidden" 
                  class="word-container"
                  :class="{ 'is-revealed': part.revealed }"
                  @click="revealPart(part)"
                  :data-index="index">
              <span class="original-text">{{ part.original }}</span>
              <span class="cover">
                <img v-if="part.processed.type === 'gif'" 
                     :src="part.processed.value" 
                     alt="hidden text" 
                     style="height: 1em; vertical-align: middle; margin: 0 0.02em;" 
                     @mouseover="handleGifMouseOver(part.processed.value)" 
                     @mouseout="handleGifMouseOut" />
                <template v-else-if="part.processed.type === 'emoji'">{{ part.processed.value }}</template>
              </span>
            </span>
            <span v-else>{{ part.original }}</span>
          </template>
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.text-input-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px;
  border: 1px solid #ccc;
  border-radius: 8px;
  background-color: #f9f9f9;
  width: min(100% - 24px, 1120px);
  box-sizing: border-box;
}

.text-input-container.has-task-tree {
  width: auto;
  margin-left: 296px;
}

.layout-wrapper {
  display: flex;
  flex-direction: row;
  width: 100%;
  align-items: flex-start;
  gap: 20px; /* Creates space between preview and controls */
}

.gif-preview-container {
  width: 110px;
  height: 110px;
  flex-shrink: 0; /* Prevent the container from shrinking */
}

.gif-preview {
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #fff; /* Optional: to give it a background */
}

.gif-preview img {
  max-width: 100%;
  max-height: 100%;
}

.text-input-area {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.controls {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 20px;
  margin-bottom: 20px;
  width: 100%;
}

.control-group {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.control-group label {
  margin-bottom: 5px;
  font-weight: bold;
}

.percentage-select,
.exact-count-input {
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 16px;
}

.text-input {
  width: 100%;
  min-height: 240px;
  padding: 15px;
  border: 1px solid #ccc;
  border-radius: 5px;
  font-size: 16px;
  resize: vertical;
  box-sizing: border-box;
  margin-bottom: 15px;
}

.textarea-wrapper {
  width: 100%;
  min-height: 240px;
  margin-bottom: 15px;
}

.text-input-placeholder {
  width: 100%;
  height: 100%;
  border: 1px solid #ccc;
  border-radius: 5px;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 16px;
  color: #888;
  cursor: pointer;
  background-color: #f0f0f0;
}

.first-letters-button {
  padding: 10px 20px;
  font-size: 16px;
  background-color: #0056b3;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  transition: background-color 0.3s ease;
  margin-bottom: 20px;
}

.back-to-test-btn {
  padding: 10px 20px;
  font-size: 16px;
  background-color: #4CAF50;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  transition: background-color 0.3s ease;
  margin-bottom: 20px;
}

.back-to-test-btn:hover {
  background-color: #45a049;
}

.word-container {
  position: relative;
  display: inline-block;
  cursor: pointer;
  border: 0.5px solid #fa6877;
  transition: border-color 0.5s ease-in-out;
}

.original-text, .cover {
  transition: opacity 0.5s ease-in-out;
}

.original-text {
  opacity: 0;
}

.cover {
  opacity: 1;
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
}

.word-container.is-revealed {
  border-color: transparent;
}

.word-container.is-revealed .original-text {
  opacity: 1;
}

.word-container.is-revealed .cover {
  opacity: 0;
  pointer-events: none;
}

.processed-output {
  margin-top: 15px;
  padding: 15px;
  border: 1px solid #eee;
  background-color: #fff;
  border-radius: 5px;
  width: 100%;
  min-height: 100px;
  max-height: 800px;
  overflow-y: auto;
  box-sizing: border-box;
  white-space: pre-wrap; /* Preserve whitespace and line breaks */
}

@media (max-width: 1100px) {
  .text-input-container.has-task-tree {
    width: min(100% - 24px, 1120px);
    margin-left: auto;
  }
}

@media (max-width: 720px) {
  .text-input-container,
  .text-input-container.has-task-tree {
    width: 100%;
    padding: 12px;
  }

  .layout-wrapper {
    flex-direction: column;
    gap: 12px;
  }

  .gif-preview-container {
    display: none;
  }

  .controls {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }

  .control-group,
  .first-letters-button,
  .back-to-test-btn {
    width: 100%;
  }

  .first-letters-button,
  .back-to-test-btn {
    min-height: 44px;
    margin-bottom: 0;
  }

  .processed-output {
    max-height: none;
  }
}
</style>
