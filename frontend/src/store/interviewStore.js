import { create } from 'zustand';

const useInterviewStore = create((set) => ({
  currentInterview: null,
  interviews: [],
  isLoading: false,
  error: null,

  setCurrentInterview: (interview) => set({ currentInterview: interview }),
  setInterviews: (interviews) => set({ interviews }),
  setIsLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),

  addInterview: (interview) =>
    set((state) => ({ interviews: [...state.interviews, interview] })),

  removeInterview: (id) =>
    set((state) => ({
      interviews: state.interviews.filter((i) => i._id !== id),
    })),

  updateInterview: (id, updates) =>
    set((state) => ({
      interviews: state.interviews.map((i) =>
        i._id === id ? { ...i, ...updates } : i
      ),
    })),
}));

export default useInterviewStore;
