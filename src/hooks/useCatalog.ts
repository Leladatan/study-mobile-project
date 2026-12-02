import { useCallback, useEffect, useMemo, useRef } from 'react';
import { DEFAULT_PAGE_SIZE, FULL_PAGE_SIZE } from '../api/countries/countriesApi';
import {
  catalogApi,
  useGetTopicsQuery,
} from '../features/catalog/api/catalogApi';
import {
  catalogUiActions,
  type CatalogSource,
} from '../features/catalog/model/catalogUiSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { REGION_NAMES, RegionCode, type Topic } from '../types/topic';

const SEARCH_DELAY = 300;

export type CatalogStatus = 'loading' | 'success' | 'error';
export type { CatalogSource };

export type RegionOption = {
  code: RegionCode;
  label: string;
};

const REGION_OPTIONS: RegionOption[] = Object.values(RegionCode)
  .map((code) => ({ code, label: REGION_NAMES[code] }))
  .sort((a, b) => a.label.localeCompare(b.label, 'ru'));

export function useCatalog() {
  const dispatch = useAppDispatch();

  const query = useAppSelector((s) => s.catalogUi.query);
  const appliedQuery = useAppSelector((s) => s.catalogUi.appliedQuery);
  const regionCode = useAppSelector((s) => s.catalogUi.regionCode);
  const pageArg = useAppSelector((s) => s.catalogUi.page);
  const perPageArg = useAppSelector((s) => s.catalogUi.perPage);
  const source = useAppSelector((s) => s.catalogUi.source);
  const demoItems = useAppSelector((s) => s.catalogUi.demoItems);
  const active = useAppSelector((s) => s.catalogUi.active);
  const storedOffset = useAppSelector((s) => s.catalogUi.scrollOffset);

  const scrollOffset = useRef(storedOffset);

  const {
    data,
    error,
    isLoading,
    isFetching,
    isError,
    isSuccess,
    refetch,
  } = useGetTopicsQuery(
    { page: pageArg, perPage: perPageArg, region: regionCode },
    { skip: !active || source !== 'network' },
  );

  const networkItems = data?.items ?? [];
  const items = source === 'demo' ? demoItems : networkItems;
  const page = source === 'demo' ? 1 : (data?.page ?? pageArg);
  const pages = source === 'demo' ? 1 : (data?.pages ?? 1);
  const total = source === 'demo' ? demoItems.length : (data?.total ?? 0);

  const status: CatalogStatus =
    source === 'demo'
      ? 'success'
      : !active
        ? 'loading'
        : isError
          ? 'error'
          : isSuccess || networkItems.length > 0
            ? 'success'
            : 'loading';

  const errorMessage =
    source === 'network' && isError && error && 'message' in error
      ? error.message
      : null;

  const hasMore = source === 'network' && status === 'success' && page < pages;
  const loadingMore =
    source === 'network' && isFetching && !isLoading && networkItems.length > 0;
  const moreError =
    source === 'network' && isError && networkItems.length > 0 ? errorMessage : null;

  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch(catalogUiActions.setAppliedQuery(query));
    }, SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [dispatch, query]);

  const setQuery = useCallback(
    (value: string) => {
      dispatch(catalogUiActions.setQuery(value));
    },
    [dispatch],
  );

  const activate = useCallback(() => {
    dispatch(catalogUiActions.activate());
  }, [dispatch]);

  const rememberOffset = useCallback(
    (offset: number) => {
      scrollOffset.current = offset;
      dispatch(catalogUiActions.setScrollOffset(offset));
    },
    [dispatch],
  );

  const selectRegion = useCallback(
    (code: RegionCode | null) => {
      dispatch(catalogUiActions.setRegion(code));
    },
    [dispatch],
  );

  const retry = useCallback(() => {
    dispatch(
      catalogUiActions.setPaging({ page: 1, perPage: DEFAULT_PAGE_SIZE }),
    );
    void refetch();
  }, [dispatch, refetch]);

  const useDemoData = useCallback(() => {
    dispatch(catalogUiActions.useDemo());
  }, [dispatch]);

  const useNetworkData = useCallback(() => {
    dispatch(catalogUiActions.useNetwork());
  }, [dispatch]);

  const loadMore = useCallback(() => {
    if (!hasMore || isFetching) return;
    dispatch(
      catalogUiActions.setPaging({ page: page + 1, perPage: DEFAULT_PAGE_SIZE }),
    );
  }, [dispatch, hasMore, isFetching, page]);

  const loadAll = useCallback(() => {
    if (!hasMore || isFetching) return;
    dispatch(
      catalogUiActions.setPaging({ page: 1, perPage: FULL_PAGE_SIZE }),
    );
  }, [dispatch, hasMore, isFetching]);

  const resetFilters = useCallback(() => {
    dispatch(catalogUiActions.resetFilters());
  }, [dispatch]);

  const visibleTopics = useMemo<Topic[]>(() => {
    const needle = appliedQuery.trim().toLowerCase();
    let list = items;

    if (source === 'demo' && regionCode !== null) {
      list = list.filter((topic) => topic.regionCode === regionCode);
    }

    if (needle.length > 0) {
      list = list.filter(
        (topic) =>
          topic.title.toLowerCase().includes(needle) ||
          topic.capital.toLowerCase().includes(needle),
      );
    }

    return list;
  }, [items, appliedQuery, source, regionCode]);

  const searchActive = appliedQuery.trim().length > 0;
  const filtersActive = query.trim().length > 0 || regionCode !== null;

  const prefetchFullCatalog = useCallback(() => {
    if (source !== 'network') return;
    void dispatch(
      catalogApi.endpoints.getTopics.initiate({
        page: 1,
        perPage: FULL_PAGE_SIZE,
        region: regionCode,
      }),
    );
  }, [dispatch, regionCode, source]);

  return {
    query,
    setQuery,
    appliedQuery,
    searchActive,
    regionCode,
    setRegionCode: selectRegion,
    regions: REGION_OPTIONS,

    visibleTopics,
    loadedCount: items.length,
    total,
    status,
    errorMessage,
    isFetching,

    hasMore,
    loadMore,
    loadAll,
    loadingMore,
    moreError,
    retry,
    prefetchFullCatalog,

    source,
    useDemoData,
    useNetworkData,

    resetFilters,
    filtersActive,

    scrollOffset,
    rememberOffset,
    activate,
  };
}

export function useWarmCatalog(enabled: boolean) {
  useGetTopicsQuery(
    { page: 1, perPage: FULL_PAGE_SIZE, region: null },
    { skip: !enabled },
  );
}
