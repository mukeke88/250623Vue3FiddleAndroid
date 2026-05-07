import { defineStore } from 'pinia'
import { useLearningStore } from './learning'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: 'local-android-session',
    user: 'Local User',
    isAuthenticated: true
  }),
  actions: {
    async login(credentials) {
      this.$patch({
        token: 'local-android-session',
        user: credentials?.username || 'Local User',
        isAuthenticated: true
      });

      const learningStore = useLearningStore();
      await learningStore.fetchProgress();

      return this.token;
    },
    async register(credentials) {
      return { username: credentials?.username || 'Local User' };
    },
    logout() {
      this.token = 'local-android-session';
      this.user = 'Local User';
      this.isAuthenticated = true;

      const learningStore = useLearningStore();
      learningStore.$reset();
    },
    async initializeStore() {
      this.token = 'local-android-session';
      this.user = 'Local User';
      this.isAuthenticated = true;

      const learningStore = useLearningStore();
      await learningStore.fetchProgress();
    },
    async fetchUserDetails() {
      this.user = 'Local User';
      return this.user;
    }
  },
})
