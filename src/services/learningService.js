const LOCAL_PROGRESS_KEY = 'android_learning_progress';

export const learningService = {
  getProgress() {
    const savedProgress = localStorage.getItem(LOCAL_PROGRESS_KEY);
    return Promise.resolve({
      data: savedProgress ? JSON.parse(savedProgress) : null
    });
  },
  saveProgress(progress) {
    localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(progress));
    return Promise.resolve({ data: progress });
  }
};
