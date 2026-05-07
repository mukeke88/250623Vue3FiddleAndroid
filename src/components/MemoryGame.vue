<script setup>
import { ref, watch, computed, onMounted, nextTick, onUnmounted } from 'vue';
import { useTextInputStore } from '../stores/textInput';
import { useLearningStore } from '../stores/learning';
import { useRoute, useRouter } from 'vue-router';

defineOptions({
  name: 'MemoryGame'
});

const route = useRoute();
const router = useRouter();

const textInputStore = useTextInputStore();
const learningStore = useLearningStore();
const lastContentId = ref(null);
const revealedIndices = ref(new Set());

const typedText = ref('');
const wordsOriginal = ref([]);
const wordsTyped = ref([]);
const gameStarted = ref(false);
const typedInputRef = ref(null);
const validationOutputRef = ref(null);

const syncRoundDurations = () => {
  const taskId = learningStore.currentTask?.id;
  if (!taskId) return;
  if (textInputStore.roundTaskId !== taskId) {
    textInputStore.clearRoundDurations();
    textInputStore.setRoundTaskId(taskId);
  }
};

const formatDuration = (secondsVal) => {
  const totalSeconds = parseFloat(secondsVal);
  if (isNaN(totalSeconds)) return '0s';

  if (totalSeconds < 60) {
    return `${secondsVal}s`;
  }

  const days = Math.floor(totalSeconds / 86400);
  const remainderDays = totalSeconds % 86400;
  const hours = Math.floor(remainderDays / 3600);
  const remainderHours = remainderDays % 3600;
  const minutes = Math.floor(remainderHours / 60);
  const seconds = Math.floor(remainderHours % 60); 

  const pad = (num) => num.toString().padStart(2, '0');

  if (days > 0) {
    return `${pad(days)}d${pad(hours)}h${pad(minutes)}m${pad(seconds)}s`;
  }
  
  if (hours > 0) {
    return `${pad(hours)}h${pad(minutes)}m${pad(seconds)}s`;
  }

  return `${pad(minutes)}m${pad(seconds)}s`;
};

const tokenizeText = (text) => {
  if (textInputStore.languageMode === 'chinese') {
    return text.match(/(\s+(?:[\w']+|[\u4e00-\u9fa5])[^\w\s\u4e00-\u9fa5]*|(?:[\w']+|[\u4e00-\u9fa5])[^\w\s\u4e00-\u9fa5]*)/g) || [];
  } 
  else {
    return text.match(/(\s*[^\s]+)/g) || [];
  }
};

const cleanText = (text) => {
  return text.replace(/ +\n/g, '\n').trimEnd();
};

watch(() => textInputStore.text, (newText) => {
  if (newText) {
    const cleanedText = cleanText(newText);
    wordsOriginal.value = tokenizeText(cleanedText);
  } else {
    wordsOriginal.value = [];
  }
}, { immediate: true });

const startGame = () => {
  gameStarted.value = true;
  typedText.value = '';
  wordsTyped.value = [];
  revealedIndices.value.clear();
  startTime.value = Date.now(); 
  altECount.value = 0;
  redBorderActive.value = false;
};

watch(() => textInputStore.contentId, (newId) => {
  if (newId && newId !== lastContentId.value) {
    startGame();
    lastContentId.value = newId;
  }
}, { deep: true });

const isFocused = ref(false);
const redBorderActive = ref(false);
const altECount = ref(0);
const startTime = ref(null);
const hintButtonRef = ref(null);
const hintButtonPosition = ref(null);
const hintDragState = ref(null);
const hintDragThreshold = 6;

const quickMode = computed({
  get: () => learningStore.quickMode,
  set: (val) => learningStore.setQuickMode(val)
});

const hyperMode = computed({
  get: () => learningStore.hyperMode,
  set: (val) => learningStore.setHyperMode(val)
});

const allCorrect = computed(() => {
  if (!gameStarted.value || typedText.value.length === 0) {
    return false;
  }
  const original = wordsOriginal.value.join('');
  return typedText.value === original;
});

const focusTypedInput = () => {
  const scrollX = window.scrollX;
  const scrollY = window.scrollY;
  typedInputRef.value?.focus({ preventScroll: true });
  window.scrollTo(scrollX, scrollY);
  requestAnimationFrame(() => {
    window.scrollTo(scrollX, scrollY);
  });
};

const getTextareaClasses = computed(() => {
  const classes = ['typed-input'];
  if (allCorrect.value && !redBorderActive.value) {
    classes.push('blue-border');
  } else if (allCorrect.value && redBorderActive.value) {
    classes.push('green-border');
  } else if (redBorderActive.value && typedText.value.length > 0) {
    classes.push('red-border');
  } else {
    classes.push('default-border');
  }
  return classes;
});

onMounted(() => {
  syncRoundDurations();
  startGame();
  lastContentId.value = textInputStore.contentId;
  nextTick(() => {
    if (typedInputRef.value) {
      focusTypedInput();
    }
  });

  window.addEventListener('keydown', handleKeyDown);

  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeyDown);
  });
});

watch(() => route.path, (newPath) => {
  if ((newPath === '/memory-game' || newPath === '/learning') && !typedText.value) {
    nextTick(() => {
      if (typedInputRef.value) {
        focusTypedInput();
      }
    });
  }
});

watch(
  () => learningStore.currentTask?.id,
  () => {
    syncRoundDurations();
  }
);

const isComposing = ref(false);
const compositionText = ref('');
const tempTypedText = ref(''); 
const textBeforeComposition = ref(''); 

const handleCompositionStart = (event) => {
  isComposing.value = true;
  textBeforeComposition.value = typedText.value;
  tempTypedText.value = event.target.value;
};

const handleCompositionUpdate = (event) => {
  compositionText.value = event.data;
  tempTypedText.value = event.target.value;
};

const runValidation = (text) => {
  if (!gameStarted.value) return;

  wordsTyped.value = tokenizeText(text);
  
  nextTick(() => {
    if (validationOutputRef.value && typedInputRef.value) {
      validationOutputRef.value.scrollTop = typedInputRef.value.scrollTop;
    }
  });
};

const segmentClauses = (text, lang, mode = 'quick') => {
  if (!text) return [];
  let regex;

  if (mode === 'hyper') {
     if (lang === 'chinese') {
        regex = /([^。\n！？]+[。\n！？])/g;
     } else {
        regex = /(\s*)([^.!]+[.!]?)/g;
     }
  } else {
      // Quick mode (default)
      if (lang === 'chinese') {
        regex = /([^，；。\n！？]+[，；。\n！？])/g;
      } else {
        regex = /(\s*)([^,.!]+[,.!]?)/g;
      }
  }

  const parts = [];
  let match;
  let lastIndex = 0;


  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      const nonDelimitedPart = text.substring(lastIndex, match.index);
      if (lang === 'chinese') {
        if (nonDelimitedPart.length > 0) {
            parts.push(nonDelimitedPart); 
        }
      } else {
        if (nonDelimitedPart.trim().length > 0) {
            parts.push(nonDelimitedPart); 
        }
      }
    }
    parts.push(match[0]); 
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    const remainingText = text.substring(lastIndex);
    if (lang === 'chinese') {
       if (remainingText.length > 0) parts.push(remainingText);
    } else {
       if (remainingText.trim().length > 0) parts.push(remainingText);
    }
  }

  return parts.filter(p => p.length > 0);
};

const handleAutocomplete = (newText, oldText) => {
  if (!quickMode.value && !hyperMode.value) return;
  if (newText.length <= oldText.length) return;

  const mode = hyperMode.value ? 'hyper' : 'quick';
  const originalText = wordsOriginal.value.join('');
  const clauses = segmentClauses(originalText, textInputStore.languageMode, mode);
  
  if (clauses.length > 0) {
    let typedClauses = '';
    let clausesMatched = 0;

    for (let i = 0; i < clauses.length; i++) {
      const currentClause = clauses[i];
      const separator = ''; 
      const potentialNextTypedClauses = i > 0 ? typedClauses + separator + currentClause : currentClause;
      if (newText.startsWith(potentialNextTypedClauses)) {
          typedClauses = potentialNextTypedClauses;
          clausesMatched++;
      } else {
          if (i === 0 && newText.startsWith(currentClause)) {
              typedClauses = currentClause;
              clausesMatched++;
          } else {
              break;
          }
      }
    }

    if (clausesMatched < clauses.length) {
      const nextClause = clauses[clausesMatched];
      const newTyping = newText.substring(typedClauses.length).trim();
      
      if (newTyping.length > 0) {
          const trimmedNextClause = nextClause.trimStart();
          const trigger = textInputStore.languageMode === 'chinese'
              ? trimmedNextClause.charAt(0)
              : trimmedNextClause.split(' ')[0];

          const isMatch = textInputStore.languageMode === 'chinese'
              ? newTyping.startsWith(trigger)
              : newTyping === trigger;

          if (trigger && isMatch) {
              let textToAutocomplete = '';
              const separator = ''; 
              for(let i=0; i <= clausesMatched; i++) {
                  textToAutocomplete += (i > 0 ? separator : '') + clauses[i];
              }


              nextTick(() => {
                  typedText.value = textToAutocomplete;
              });
          }
      }
    }
  }
};

const handleCompositionEnd = (event) => {
  isComposing.value = false;
  compositionText.value = '';
  tempTypedText.value = '';
  
  const finalValue = event.target.value;
  
  handleAutocomplete(finalValue, textBeforeComposition.value);

  typedText.value = finalValue; 
  runValidation(finalValue);
};

const handleInput = (event) => {
  if (isComposing.value) {
    tempTypedText.value = event.target.value;
  }
};

watch(typedText, (newTypedText, oldTypedText) => {
  if (newTypedText.length === 0) {
    startTime.value = Date.now();
    altECount.value = 0;
    redBorderActive.value = false;
    revealedIndices.value.clear();
  }

  if (isComposing.value) return;

  handleAutocomplete(newTypedText, oldTypedText);
  runValidation(newTypedText);
});

const emit = defineEmits(['roundComplete']);

watch(allCorrect, (newVal, oldVal) => {
  if (newVal && !oldVal) { 
    if (startTime.value !== null) {
      const duration = Date.now() - startTime.value;
      const durationSec = (duration / 1000).toFixed(2);
      textInputStore.addRoundDuration(durationSec, altECount.value);
      emit('roundComplete', { duration: durationSec, altECount: altECount.value });
    }
  }
});

const displayedWords = computed(() => {
  const result = [];
  const textToTokenize = isComposing.value && tempTypedText.value ? tempTypedText.value : typedText.value;
  const typedWords = isComposing.value && tempTypedText.value ? tokenizeText(textToTokenize) : wordsTyped.value;
  const originalWords = wordsOriginal.value;

  for (let i = 0; i < typedWords.length; i++) {
    const typedWord = typedWords[i];
    const isLastTypedWord = (i === typedWords.length - 1);

    if (isLastTypedWord && isComposing.value) {
      result.push({ text: typedWord, class: 'composing-word' });
      continue;
    }
    
    if (i >= originalWords.length) {
      result.push({ text: typedWord, class: 'incorrect-word' });
      continue;
    }

    const originalWord = originalWords[i];

    if (typedWord === originalWord) {
      if (revealedIndices.value.has(i)) {
        result.push({ text: originalWord, class: 'revealed-word' });
      } else {
        result.push({ text: originalWord, class: 'correct-word' });
      }
    } else if (isLastTypedWord && originalWord.startsWith(typedWord)) {
      result.push({ text: typedWord, class: 'partial-word' });
    } else {
      result.push({ text: typedWord, class: 'incorrect-word' });
    }
  }
  return result;
});

const revealWordAtIndex = (targetIndex, { focusAfterReveal = true } = {}) => {
  if (targetIndex >= wordsOriginal.value.length) return false;

  const beforeText = typedText.value;
  const beforeRevealCount = revealedIndices.value.size;

  for (let i = 0; i <= targetIndex; i++) {
    if (i >= wordsTyped.value.length || wordsTyped.value[i] !== wordsOriginal.value[i]) {
      revealedIndices.value.add(i);
    }
  }
  const correctedPart = wordsOriginal.value.slice(0, targetIndex + 1);
  const remainingTypedPart = wordsTyped.value.slice(targetIndex + 1);
  const newTextArray = correctedPart.concat(remainingTypedPart);
  typedText.value = newTextArray.join('');
  if (focusAfterReveal) {
    nextTick(() => {
      focusTypedInput();
    });
  }

  return typedText.value !== beforeText || revealedIndices.value.size !== beforeRevealCount;
};

const handleWordClick = (index) => {
  if (index < wordsTyped.value.length && wordsTyped.value[index] !== wordsOriginal.value[index]) {
    revealWordAtIndex(index);
  }
};

const revealClause = ({ focusAfterReveal = true } = {}) => {
    const originalText = wordsOriginal.value.join('');
    const mode = hyperMode.value ? 'hyper' : 'quick';
    const clauses = segmentClauses(originalText, textInputStore.languageMode, mode);
    if (clauses.length === 0) return false;

    let wordsCounted = 0;
    let clauseToRevealEndWordIndex = -1;

    for (const clause of clauses) {
        const clauseWords = tokenizeText(clause);
        const clauseWordCount = clauseWords.length;

        // --- FIX START: Skip clauses that produce no tokens (like purely newline segments) ---
        if (clauseWordCount === 0) {
            continue;
        }
        // --- FIX END ---

        if (wordsCounted >= wordsTyped.value.length) {
            clauseToRevealEndWordIndex = wordsCounted + clauseWordCount - 1;
            break;
        }
        
        let clauseIsFullyTypedAndCorrect = true;
        for (let j = 0; j < clauseWordCount; j++) {
            const wordIndex = wordsCounted + j;
            if (wordIndex >= wordsTyped.value.length || wordsTyped.value[wordIndex] !== wordsOriginal.value[wordIndex]) {
                clauseIsFullyTypedAndCorrect = false;
                break;
            }
        }
        
        if (!clauseIsFullyTypedAndCorrect) {
            clauseToRevealEndWordIndex = wordsCounted + clauseWordCount - 1;
            break;
        }

        wordsCounted += clauseWordCount;
    }

    if (clauseToRevealEndWordIndex !== -1 && clauseToRevealEndWordIndex < wordsOriginal.value.length) {
        return revealWordAtIndex(clauseToRevealEndWordIndex, { focusAfterReveal });
    }

    return false;
};

const revealWord = ({ focusAfterReveal = true } = {}) => {
    const incorrectIndices = wordsTyped.value.map((word, i) =>
      (word !== wordsOriginal.value[i] && i < wordsOriginal.value.length) ? i : -1
    ).filter(i => i !== -1);

    if (incorrectIndices.length > 0) {
      const lastIncorrectIndex = incorrectIndices[incorrectIndices.length - 1];
      return revealWordAtIndex(lastIncorrectIndex, { focusAfterReveal });
    }

    const nextWordIndex = wordsTyped.value.length;
    if (nextWordIndex < wordsOriginal.value.length) {
      return revealWordAtIndex(nextWordIndex, { focusAfterReveal });
    }

    return false;
}

const handleAltEAction = ({ revealWhenUnfocused = false, focusAfterReveal = true } = {}) => {
  redBorderActive.value = true;

  if (!isFocused.value && !revealWhenUnfocused) {
    focusTypedInput();
    return;
  }

  if (focusAfterReveal) {
    focusTypedInput();
  }

  const revealed = (quickMode.value || hyperMode.value)
    ? revealClause({ focusAfterReveal })
    : revealWord({ focusAfterReveal });

  if (revealed) {
    altECount.value++;
  }
};

const clampHintButtonPosition = (x, y) => {
  const button = hintButtonRef.value;
  if (!button) return { x, y };

  const rect = button.getBoundingClientRect();
  const padding = 8;
  const maxX = Math.max(padding, window.innerWidth - rect.width - padding);
  const maxY = Math.max(padding, window.innerHeight - rect.height - padding);

  return {
    x: Math.min(Math.max(padding, x), maxX),
    y: Math.min(Math.max(padding, y), maxY)
  };
};

const hintButtonStyle = computed(() => {
  if (!hintButtonPosition.value) return {};

  return {
    left: `${hintButtonPosition.value.x}px`,
    top: `${hintButtonPosition.value.y}px`,
    right: 'auto',
    bottom: 'auto',
    transform: 'none'
  };
});

const handleHintButtonPointerDown = (event) => {
  const button = hintButtonRef.value;
  if (button) {
    const rect = button.getBoundingClientRect();
    hintDragState.value = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      hasDragged: false
    };
    hintButtonPosition.value = clampHintButtonPosition(rect.left, rect.top);
    button.setPointerCapture?.(event.pointerId);
  }
};

const handleHintButtonPointerMove = (event) => {
  const dragState = hintDragState.value;
  if (!dragState || dragState.pointerId !== event.pointerId) return;

  const deltaX = event.clientX - dragState.startX;
  const deltaY = event.clientY - dragState.startY;
  if (Math.hypot(deltaX, deltaY) >= hintDragThreshold) {
    dragState.hasDragged = true;
  }

  hintButtonPosition.value = clampHintButtonPosition(
    event.clientX - dragState.offsetX,
    event.clientY - dragState.offsetY
  );
};

const handleHintButtonPointerEnd = (event) => {
  const dragState = hintDragState.value;
  if (!dragState || dragState.pointerId !== event.pointerId) return;

  hintButtonRef.value?.releasePointerCapture?.(event.pointerId);
  hintDragState.value = null;

  if (!dragState.hasDragged) {
    handleAltEAction({ revealWhenUnfocused: true, focusAfterReveal: false });
  }
};

const handleKeyDown = (event) => {
  if (event.altKey && event.key.toLowerCase() === 't') {
    event.preventDefault();
    router.push('/show-first-letters');
    return;
  }

  if (event.altKey && event.key.toLowerCase() === 'q') {
    event.preventDefault(); 
    quickMode.value = !quickMode.value; 
    return; 
  }

  if (event.altKey && event.key.toLowerCase() === 'h') {
    event.preventDefault(); 
    hyperMode.value = !hyperMode.value; 
    return; 
  }

  const isHotKey = (event.altKey && event.key.toLowerCase() === 'e');

  if (!isHotKey) return;

  if (event.repeat) return;

  event.preventDefault();

  handleAltEAction();
};

</script>

<template>
  <div class="memory-game-container page-content">
    <button
      v-if="gameStarted"
      ref="hintButtonRef"
      type="button"
      class="floating-hint-button"
      :class="{ 'is-dragging': hintDragState }"
      :style="hintButtonStyle"
      aria-label="Reveal hint"
      @pointerdown.prevent="handleHintButtonPointerDown($event)"
      @pointermove.prevent="handleHintButtonPointerMove($event)"
      @pointerup.prevent="handleHintButtonPointerEnd($event)"
      @pointercancel.prevent="handleHintButtonPointerEnd($event)"
      @click.prevent
    >
      Hint
      <span v-if="altECount > 0" class="floating-hint-count">{{ altECount }}</span>
    </button>
    <div v-if="textInputStore.showFirstLetters" class="sfl-hint">
      {{ textInputStore.firstLettersContent }}
    </div>
    <div class="main-game-area">
      <div v-if="gameStarted" class="game-area">
        <div class="validation-output" ref="validationOutputRef">
          <span
            v-for="(word, index) in displayedWords"
            :key="index"
            :class="word.class"
            @click="handleWordClick(index)"
          >{{ word.text }}</span>
        </div>
        <textarea
          v-model="typedText"
          placeholder=""
          :class="getTextareaClasses"
          @input="handleInput"
          @compositionstart="handleCompositionStart"
          @compositionupdate="handleCompositionUpdate"
          @compositionend="handleCompositionEnd($event)"
          @focus="isFocused = true"
          @blur="isFocused = false"
          ref="typedInputRef"
          wrap="soft"
          spellcheck="false"
        ></textarea>
      </div>
      <div class="results-container">
        <div class="navigation-links">
          <router-link to="/show-first-letters" class="back-link">Back to Practice</router-link>
        </div>
        <div class="quick-mode-toggle">
          <input type="checkbox" id="quickMode" v-model="quickMode" />
          <label for="quickMode">Quick Mode</label>
        </div>
        <div class="hyper-mode-toggle">
          <input type="checkbox" id="hyperMode" v-model="hyperMode" />
          <label for="hyperMode">Hyper Mode</label>
        </div>
        <h3>Round Durations</h3>
        <ol>
          <li v-for="(record, index) in textInputStore.roundDurations" :key="index">
           {{ formatDuration(record.duration) }} [{{ record.altE }}]
          </li>
        </ol>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sfl-hint {
  display: none;
}
.memory-game-container {
  padding: 16px;
  border: 1px solid #ccc;
  border-radius: 8px;
  background-color: #f9f9f9;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  width: min(100% - 24px, 1120px);
  box-sizing: border-box;
}

.main-game-area {
  display: flex;
  gap: 20px;
}

.game-area {
  flex: 1;
  position: relative;
}

.results-container {
  width: 200px;
  border-left: 1px solid #ccc;
  padding-left: 20px;
}

.navigation-links {
  margin-bottom: 20px;
}

.back-link {
  display: inline-block;
  color: #0056b3;
  text-decoration: none;
  font-weight: bold;
  font-size: 14px;
}

.back-link:hover {
  text-decoration: underline;
}

.validation-output {
  width: 100%;
  min-height: 60vh;
  padding: 15px;
  border: 1px solid #ccc;
  border-radius: 5px;
  font-size: 16px;
  box-sizing: border-box;
  margin: 0;
  white-space: pre-wrap;
  word-wrap: break-word;
  font-family: inherit;
  line-height: inherit;
  z-index: 0;
  overflow-y: auto;
}

.typed-input {
  position: absolute;
  top: 0;
  left: 0;
  background-color: transparent;
  color: transparent;
  caret-color: black;
  resize: none;
  z-index: 1;
  width: 100%;
  min-height: 60vh;
  padding: 15px;
  border-radius: 5px;
  font-size: 16px;
  box-sizing: border-box;
  margin: 0;
  white-space: pre-wrap;
  word-wrap: break-word;
  font-family: inherit;
  line-height: inherit;
}

.typed-input.red-border {
  border: 2px solid red;
  padding: 14px; /* adjust for border */
  outline: none;
}

.typed-input.green-border {
  border: 2px solid green;
  padding: 14px; /* adjust for border */
  outline: none;
}

.typed-input.blue-border {
  border: 2px solid blue;
  padding: 14px; /* adjust for border */
  outline: none;
}

.typed-input.default-border {
  border: 2px solid #ccc;
  padding: 14px;
}

.correct-word {
  color: green;
}

.revealed-word {
  color: purple;
}

.incorrect-word {
  color: rgb(255, 0, 0);
}

.partial-word {
  color: rgba(107, 109, 0);
}

.composing-word {
  color: black;
}

.sfl-hint {
  width: 100%;
  padding: 15px;
  border: 1px solid #ddd;
  border-radius: 5px;
  background-color: #f0f0f0;
  color: #888;
  margin-bottom: 10px;
  white-space: pre-wrap;
  word-wrap: break-word;
  font-family: inherit;
  line-height: inherit;
  font-size: 16px;
  box-sizing: border-box;
}

.floating-hint-button {
  position: fixed;
  left: max(18px, env(safe-area-inset-left));
  top: 50%;
  z-index: 2000;
  display: inline-flex;
  min-width: 72px;
  min-height: 52px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 0 16px;
  border: 0;
  border-radius: 999px;
  background: #d32f2f;
  color: #fff;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.24);
  cursor: pointer;
  font-weight: 700;
  touch-action: none;
  user-select: none;
  transform: translateY(-50%);
}

.floating-hint-button:active {
  background: #b71c1c;
}

.floating-hint-button.is-dragging {
  cursor: grabbing;
}

.floating-hint-button.is-dragging:active {
  transform: none;
}

.floating-hint-count {
  min-width: 22px;
  height: 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.2);
  font-size: 13px;
  font-weight: 700;
}

@media (max-width: 720px) {
  .memory-game-container {
    width: 100%;
    padding: 12px;
  }

  .main-game-area {
    flex-direction: column;
  }

  .results-container {
    width: 100%;
    border-left: 0;
    border-top: 1px solid #ccc;
    padding: 12px 0 0;
  }

  .back-link {
    min-height: 44px;
    display: inline-flex;
    align-items: center;
  }

  .validation-output,
  .typed-input {
    min-height: 58vh;
  }
}
</style>
