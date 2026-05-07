import { defineStore } from 'pinia';

export const useTextInputStore = defineStore('textInput', {
  state: () => ({
    text: '',
    languageMode: 'english',
    isInputActive: true, // New state property
    showFirstLetters: false, // New state property
    firstLettersContent: '', // New state property
    contentId: null,
    roundDurations: [], // Store for round durations data
    roundTaskId: null,
  }),
  actions: {
    setText(newText) {
      this.text = newText;
    },
    setFirstLettersContent(content) {
      this.firstLettersContent = content;
    },
    setLanguageMode(mode) {
      this.languageMode = mode;
    },
    setInputActive(isActive) { // New action
      this.isInputActive = isActive;
    },
    toggleFirstLetters(value) { // New action
      this.showFirstLetters = value;
      if (value) {
        this.isInputActive = false;
      }
    },
    processText(text) {
      this.text = text;
      this.contentId = Date.now();
    },
    addRoundDuration(duration, altE) { // New action for adding round duration
      this.roundDurations.push({
        duration: duration,
        altE: altE
      });
    },
    clearRoundDurations() { // New action for clearing durations
      this.roundDurations = [];
    },
    setRoundTaskId(taskId) {
      this.roundTaskId = taskId;
    }
  },
});
