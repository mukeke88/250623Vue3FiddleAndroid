<template>
  <div class="learning-container page-content" :class="{ 'has-task-tree': showTaskTree }">
    <TaskTree />
    <div v-if="isLoadingProgress" class="loading-indicator">
      <div class="spinner"></div>
      <p>Loading saved progress...</p>
    </div>
    <div v-else-if="!learningStore.isLoaded" class="loading-state">
      <h1>Learning Mode</h1>
      <p>Paste your learning material (Markdown) below to begin.</p>
      
      <textarea 
        v-model="customInput" 
        placeholder="### Chapter 1&#10;Sentence 1. Sentence 2.&#10;&#10;### Chapter 2&#10;..." 
        class="import-textarea"
      ></textarea>
      
      <div class="language-selection">
          <label class="radio-label">
              <input type="radio" value="chinese" v-model="selectedLanguage"> Chinese (Split by 。！？)
          </label>
          <label class="radio-label">
              <input type="radio" value="english" v-model="selectedLanguage"> English (Split by .!?)
          </label>
      </div>

      <div class="options-container">
          <label class="checkbox-label">
              <input type="checkbox" v-model="splitSentencesEnabled"> Enable Sentence-Level Splitting
          </label>
      </div>

      <div class="button-group">
        <button @click="loadCustom" class="action-btn primary" :disabled="!customInput">Start Custom Course</button>
      </div>
    </div>
    <div v-else>
      <div class="status-bar">
        <div class="progress-info">
            <span class="progress-text">Progress: {{ learningStore.currentIndex }} / {{ learningStore.tasks.length }}</span>
            <div class="progress-bar-bg">
                <div class="progress-bar-fill" :style="{ width: learningStore.progressPercent + '%' }"></div>
            </div>
        </div>
        <div class="current-task" v-if="learningStore.currentTask">
            <strong>Current Task:</strong> {{ learningStore.currentTask.label }}
            <span class="parent-info" v-if="learningStore.currentTask.parentInfo">
                ({{ learningStore.currentTask.parentInfo }})
            </span>
        </div>
      </div>

      <div v-if="learningStore.isComplete" class="completion-screen">
          <h2>Congratulations!</h2>
          <p>You have completed the entire course.</p>
          <div class="completion-actions">
            <button @click="startNewCourse" class="action-btn new-course-btn">Start New Course</button>
          </div>
      </div>
      <div v-else class="game-wrapper">
          <div class="mode-actions">
            <button @click="goToPractice" class="practice-link">
               📖 Go to Practice (First Letters)
            </button>
            <span class="mode-hint">Study first, then test below ↓</span>
          </div>

          <MemoryGame 
            :key="`${learningStore.currentTask.id}-${retryCount}`" 
            @roundComplete="handleRoundComplete"
          />
      </div>
    </div>
    
    <!-- Feedback Modal -->
    <div v-if="showFeedback" class="feedback-overlay">
        <div class="feedback-modal" :class="{ success: isSuccess, failure: !isSuccess }">
            <h3>{{ feedbackTitle }}</h3>
            <p>{{ feedbackMessage }}</p>
            <button @click="handleFeedbackConfirm" class="confirm-btn">
                {{ isSuccess ? 'Next Task →' : 'Try Again ↺' }}
            </button>
        </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useLearningStore } from '../stores/learning';
import { useTextInputStore } from '../stores/textInput';
import MemoryGame from '../components/MemoryGame.vue';
import TaskTree from '../components/TaskTree.vue';

const router = useRouter();
const learningStore = useLearningStore();
const textInputStore = useTextInputStore();

const showFeedback = ref(false);
const isSuccess = ref(false);
const feedbackTitle = ref('');
const feedbackMessage = ref('');
const retryCount = ref(0);
const customInput = ref('');
const selectedLanguage = ref('chinese');
const splitSentencesEnabled = ref(false);
const isLoadingProgress = ref(false);
const showTaskTree = computed(() => learningStore.isLoaded && learningStore.tasks.length > 0);

watch(selectedLanguage, (newVal) => {
    if (newVal === 'chinese') {
        splitSentencesEnabled.value = false;
    } else {
        splitSentencesEnabled.value = true;
    }
}, { immediate: true });

const handleGlobalKeyDown = (event) => {
    if (showFeedback.value && event.key === 'Enter') {
        event.preventDefault();
        event.stopPropagation();
        handleFeedbackConfirm();
    }
};

onMounted(async () => {
    window.addEventListener('keydown', handleGlobalKeyDown);
    if (!learningStore.isLoaded) {
        isLoadingProgress.value = true;
        await learningStore.fetchProgress();
        isLoadingProgress.value = false;
        // If progress was loaded, ensure the text input store is synced
        if (learningStore.isLoaded && learningStore.currentTask) {
            textInputStore.setText(learningStore.currentTask.content);
            textInputStore.setLanguageMode(learningStore.languageMode);
        }
    }
});

onUnmounted(() => {
    window.removeEventListener('keydown', handleGlobalKeyDown);
});

const loadCustom = () => {
    if (!customInput.value) return;
    learningStore.loadContent(customInput.value, selectedLanguage.value, splitSentencesEnabled.value);
    goToPractice();
};

const goToPractice = () => {
    // Content is already synced via watcher, but we ensure it matches current task just in case
    if (learningStore.currentTask) {
        textInputStore.setText(learningStore.currentTask.content);
        textInputStore.setLanguageMode(learningStore.languageMode);
    }
    router.push('/show-first-letters');
};

// Sync current task content to textInputStore
watch(() => learningStore.currentTask, (newTask) => {
    if (newTask) {
        textInputStore.setText(newTask.content);
        textInputStore.setLanguageMode(learningStore.languageMode); 
    }
}, { immediate: true });

const handleRoundComplete = ({ duration, altECount }) => {
    if (altECount === 0) {
        isSuccess.value = true;
        feedbackTitle.value = 'Excellent!';
        feedbackMessage.value = 'Task completed perfectly.';
    } else {
        isSuccess.value = false;
        feedbackTitle.value = 'Hints Used';
        feedbackMessage.value = `You used hints ${altECount} times. You must complete the task without hints to proceed.`;
    }
    showFeedback.value = true;
};

const handleFeedbackConfirm = () => {
    showFeedback.value = false;
    if (isSuccess.value) {
        retryCount.value = 0;
        const hasNext = learningStore.advanceTask();
        if (hasNext && !learningStore.isComplete) {
            goToPractice();
        }
    } else {
        retryCount.value++;
    }
};

const startNewCourse = () => {
    learningStore.startNewCourse();
    customInput.value = '';
    selectedLanguage.value = 'chinese';
    splitSentencesEnabled.value = false;
};
</script>

<style scoped>
.learning-container {
    width: min(100% - 24px, 1120px);
    max-width: 1120px;
    margin: 0 auto;
    padding: 16px;
}

.learning-container.has-task-tree {
    max-width: none;
    width: auto;
    margin: 0 16px 0 296px;
    padding-left: 0;
}

.loading-indicator {
    text-align: center;
    padding: 60px 30px;
    max-width: 400px;
    margin: 0 auto;
}

.spinner {
    border: 4px solid #f3f3f3;
    border-top: 4px solid #2196F3;
    border-radius: 50%;
    width: 50px;
    height: 50px;
    animation: spin 1s linear infinite;
    margin: 0 auto 20px;
}

@keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}

@media (max-width: 1100px) {
    .learning-container.has-task-tree {
        width: min(100% - 24px, 1120px);
        margin: 0 auto;
        padding-left: 16px;
    }
}

.loading-indicator p {
    color: #666;
    font-size: 16px;
}

.loading-state {
    text-align: center;
    padding: 30px;
    max-width: 600px;
    margin: 0 auto;
}

.import-textarea {
    width: 100%;
    min-height: 240px;
    padding: 10px;
    margin: 20px 0;
    border: 1px solid #ccc;
    border-radius: 4px;
    font-family: monospace;
    resize: vertical;
    font-size: 16px;
}

.language-selection {
    margin-bottom: 20px;
    display: flex;
    justify-content: center;
    gap: 20px;
    flex-wrap: wrap;
}

.radio-label {
    cursor: pointer;
    font-size: 16px;
    display: flex;
    align-items: center;
    gap: 5px;
}

.options-container {
    margin-bottom: 20px;
    display: flex;
    justify-content: center;
}

.checkbox-label {
    cursor: pointer;
    font-size: 16px;
    display: flex;
    align-items: center;
    gap: 5px;
}

.button-group {
    display: flex;
    gap: 10px;
    justify-content: center;
}

.action-btn {
    padding: 10px 20px;
    font-size: 16px;
    cursor: pointer;
    border: none;
    border-radius: 4px;
}

.action-btn.primary {
    background-color: #2196F3;
    color: white;
}

.action-btn.primary:disabled {
    background-color: #ccc;
    cursor: not-allowed;
}

.mode-actions {
    margin-bottom: 20px;
    padding: 15px;
    background: #e3f2fd;
    border-radius: 8px;
    display: flex;
    align-items: center;
    gap: 15px;
    border: 1px solid #bbdefb;
}

.practice-link {
    background: #1976D2;
    color: white;
    border: none;
    padding: 10px 20px;
    border-radius: 4px;
    cursor: pointer;
    font-weight: bold;
    font-size: 15px;
}

.practice-link:hover {
    background: #1565C0;
}

.mode-hint {
    color: #0D47A1;
    font-size: 14px;
}

.status-bar {
    background: #f0f0f0;
    padding: 15px;
    border-radius: 8px;
    margin-bottom: 20px;
    border: 1px solid #ddd;
}

.progress-info {
    margin-bottom: 10px;
}

.progress-text {
    font-weight: bold;
    margin-right: 10px;
}

.progress-bar-bg {
    background: #ccc;
    height: 10px;
    border-radius: 5px;
    overflow: hidden;
    margin-top: 5px;
}

.progress-bar-fill {
    background: #4caf50;
    height: 100%;
    transition: width 0.3s ease;
}

.current-task {
    font-size: 18px;
}

.parent-info {
    color: #666;
    font-size: 14px;
    margin-left: 5px;
}

.completion-screen {
    text-align: center;
    padding: 40px;
    background: #e8f5e9;
    border-radius: 8px;
    color: #2e7d32;
}

.completion-actions {
    display: flex;
    gap: 15px;
    justify-content: center;
    margin-top: 20px;
}

.new-course-btn {
    padding: 12px 24px;
    background: #1976D2;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 16px;
    font-weight: bold;
}

.new-course-btn:hover {
    background: #1565C0;
}

.feedback-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: transparent;
    display: flex;
    justify-content: flex-end; /* Align to the right */
    align-items: flex-start; /* Align to the top */
    z-index: 1000;
    padding: 20px; /* Add some padding from the corner */
    pointer-events: none;
}

.feedback-modal {
    background: white;
    padding: 15px; /* Reduced padding */
    border-radius: 8px;
    text-align: center;
    width: 250px; /* Reduced width */
    box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    font-size: 14px; /* Smaller base font size */
    pointer-events: auto;
}

.feedback-modal.success {
    border-top: 5px solid #4caf50;
}

.feedback-modal.failure {
    border-top: 5px solid #f44336;
}

.feedback-modal h3 {
    margin-top: 0;
    font-size: 16px; /* Smaller heading font size */
}

.feedback-modal p {
    font-size: 13px; /* Smaller paragraph font size */
}

.confirm-btn {
    margin-top: 10px; /* Reduced margin-top */
    padding: 6px 12px; /* Reduced padding */
    cursor: pointer;
    border: none;
    border-radius: 4px;
    background: #eee;
    font-size: 12px; /* Smaller button font size */
}

.feedback-modal.success .confirm-btn {
    background: #4caf50;
    color: white;
}

.feedback-modal.failure .confirm-btn {
    background: #f44336;
    color: white;
}

@media (max-width: 720px) {
    .learning-container,
    .learning-container.has-task-tree {
        width: 100%;
        padding: 12px;
    }

    .loading-state {
        padding: 16px 0;
    }

    .language-selection,
    .mode-actions,
    .completion-actions {
        align-items: stretch;
        flex-direction: column;
    }

    .practice-link,
    .action-btn,
    .new-course-btn {
        width: 100%;
        min-height: 44px;
    }

    .feedback-overlay {
        padding: 12px;
    }

    .feedback-modal {
        width: min(100%, 320px);
    }
}
</style>
