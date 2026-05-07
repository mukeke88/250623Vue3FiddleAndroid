import { defineStore } from 'pinia';
import { parseStructure, generateLearningPath } from '../utils/textParser.js';
import { useTextInputStore } from './textInput';

const LOCAL_PROGRESS_KEY = 'android_learning_progress';

export const useLearningStore = defineStore('learning', {
  state: () => ({
    tasks: [],
    currentIndex: 0,
    parsedStructure: null,
    isLoaded: false,
    languageMode: 'chinese',
    rawText: '',
    splitSentencesEnabled: true,
    quickMode: localStorage.getItem('learning_quickMode') === 'true',
    hyperMode: localStorage.getItem('learning_hyperMode') === 'true'
  }),
  getters: {
    currentTask: (state) => state.tasks[state.currentIndex] || null,
    progressPercent: (state) => {
      if (state.tasks.length === 0) return 0;
      return Math.round((state.currentIndex / state.tasks.length) * 100);
    },
    isComplete: (state) => state.tasks.length > 0 && state.currentIndex >= state.tasks.length
  },
  actions: {
    async fetchProgress() {
      try {
        const savedProgress = localStorage.getItem(LOCAL_PROGRESS_KEY);
        if (savedProgress) {
          const { rawText, currentIndex, language, splitSentences } = JSON.parse(savedProgress);
          if (rawText) {
            this.rawText = rawText;
            this.languageMode = language || 'chinese';
            this.splitSentencesEnabled = splitSentences !== undefined ? splitSentences : true;

            const structure = parseStructure(rawText);
            this.parsedStructure = structure;
            this.tasks = generateLearningPath(structure, this.languageMode, this.splitSentencesEnabled);
            this.currentIndex = currentIndex || 0;
            this.isLoaded = true;
            this.updateTaskStatuses();

            // Sync to textInputStore so other pages (like Show First Letters) have the data
            if (this.currentTask) {
              const textInputStore = useTextInputStore();
              textInputStore.setText(this.currentTask.content);
              textInputStore.setLanguageMode(this.languageMode);
            }
          }
        }
      } catch (error) {
        console.error('Failed to load local learning progress:', error);
        localStorage.removeItem(LOCAL_PROGRESS_KEY);
      }
    },

    async saveProgressToDb() {
      if (!this.isLoaded) return;

      try {
        localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify({
          rawText: this.rawText,
          currentIndex: this.currentIndex,
          language: this.languageMode,
          splitSentences: this.splitSentencesEnabled
        }));
      } catch (error) {
        console.error('Failed to save local learning progress:', error);
      }
    },

    loadContent(markdown, language = 'chinese', splitSentencesEnabled = true) {
      this.rawText = markdown;
      this.languageMode = language;
      this.splitSentencesEnabled = splitSentencesEnabled;
      
      const structure = parseStructure(markdown);
      this.parsedStructure = structure;
      this.tasks = generateLearningPath(structure, language, splitSentencesEnabled);
      this.isLoaded = true;
      
      // Always start from the beginning when loading new content
      this.currentIndex = 0;
      localStorage.setItem('learning_currentIndex', 0);
      
      this.updateTaskStatuses();
      this.saveProgressToDb();
    },
    
    updateTaskStatuses() {
      this.tasks.forEach((task, index) => {
        if (index < this.currentIndex) {
          task.status = 'completed';
        } else if (index === this.currentIndex) {
          task.status = 'current';
        } else {
          task.status = 'locked';
        }
      });
    },

    advanceTask() {
      if (this.currentIndex < this.tasks.length) {
        this.currentIndex++;
        localStorage.setItem('learning_currentIndex', this.currentIndex);
        this.updateTaskStatuses();
        this.saveProgressToDb();
        return true;
      }
      return false;
    },

    startNewCourse() {
      // Clear all learning state to allow inputting new materials
      this.tasks = [];
      this.currentIndex = 0;
      this.parsedStructure = null;
      this.isLoaded = false;
      this.rawText = '';
      localStorage.removeItem('learning_currentIndex');
      localStorage.removeItem(LOCAL_PROGRESS_KEY);
    },

    setQuickMode(value) {
      this.quickMode = value;
      localStorage.setItem('learning_quickMode', value);
      if (value) {
        this.hyperMode = false;
        localStorage.setItem('learning_hyperMode', false);
      }
    },

    setHyperMode(value) {
      this.hyperMode = value;
      localStorage.setItem('learning_hyperMode', value);
      if (value) {
        this.quickMode = false;
        localStorage.setItem('learning_quickMode', false);
      }
    }
  }
});
