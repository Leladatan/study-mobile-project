import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { DEFAULT_PAGE_SIZE } from '../../../api/countries/countriesApi';
import { DEMO_TOPICS } from '../../../data/fixtures';
import { RegionCode, type Topic } from '../../../types/topic';

export type CatalogSource = 'network' | 'demo';

export type CatalogUiState = {
  query: string;
  appliedQuery: string;
  regionCode: RegionCode | null;
  page: number;
  perPage: number;
  source: CatalogSource;
  demoItems: Topic[];
  active: boolean;
  scrollOffset: number;
};

const initialState: CatalogUiState = {
  query: '',
  appliedQuery: '',
  regionCode: null,
  page: 1,
  perPage: DEFAULT_PAGE_SIZE,
  source: 'network',
  demoItems: [],
  active: false,
  scrollOffset: 0,
};

const catalogUiSlice = createSlice({
  name: 'catalogUi',
  initialState,
  reducers: {
    setQuery(state, action: PayloadAction<string>) {
      state.query = action.payload;
    },
    setAppliedQuery(state, action: PayloadAction<string>) {
      state.appliedQuery = action.payload;
    },
    setRegion(state, action: PayloadAction<RegionCode | null>) {
      if (state.regionCode === action.payload) return;
      state.regionCode = action.payload;
      state.page = 1;
      state.perPage = DEFAULT_PAGE_SIZE;
    },
    setPage(state, action: PayloadAction<number>) {
      state.page = action.payload;
    },
    setPerPage(state, action: PayloadAction<number>) {
      state.perPage = action.payload;
    },
    setPaging(
      state,
      action: PayloadAction<{ page: number; perPage: number }>,
    ) {
      state.page = action.payload.page;
      state.perPage = action.payload.perPage;
    },
    activate(state) {
      state.active = true;
    },
    useDemo(state) {
      state.source = 'demo';
      state.demoItems = DEMO_TOPICS;
    },
    useNetwork(state) {
      state.source = 'network';
      state.page = 1;
      state.perPage = DEFAULT_PAGE_SIZE;
      state.active = true;
      state.demoItems = [];
    },
    resetFilters(state) {
      state.query = '';
      state.appliedQuery = '';
      state.regionCode = null;
      state.page = 1;
      state.perPage = DEFAULT_PAGE_SIZE;
    },
    setScrollOffset(state, action: PayloadAction<number>) {
      state.scrollOffset = action.payload;
    },
  },
});

export const catalogUiActions = catalogUiSlice.actions;
export default catalogUiSlice.reducer;
