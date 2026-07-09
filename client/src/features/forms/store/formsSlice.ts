import { createSlice } from '@reduxjs/toolkit';
import type { ImportedForm } from '../types/forms.types';

interface FormsState {
  importedForms: ImportedForm[];
  isLoading: boolean;
}

const initialState: FormsState = {
  importedForms: [],
  isLoading: false,
};

const formsSlice = createSlice({
  name: 'forms',
  initialState,
  reducers: {
    setImportedForms: (state, action) => {
      state.importedForms = action.payload;
    },
    setFormsLoading: (state, action) => {
      state.isLoading = action.payload;
    },
  },
});

export const { setImportedForms, setFormsLoading } = formsSlice.actions;
export const formsReducer = formsSlice.reducer;
