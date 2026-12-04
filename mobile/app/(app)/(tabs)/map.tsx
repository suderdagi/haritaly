import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import MapView, { LongPressEvent, MapPressEvent } from 'react-native-maps';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, palette, radius, screenPadding, shadow, space } from '@/src/theme';
import { useAuth } from '@/src/store/auth';
import { useUserLocation } from '@/src/store/location';
import { usePlaces } from '@/src/hooks/usePlaces';
import { Category, categoryPlural } from '@/src/lib/categories';
import { Coordinates, regionAround, regionContains, regionForPoints, regionRadius } from '@/src/lib/geo';
import { haptics } from '@/src/lib/haptics';
import { clusterSpots, groupIntoSpots, Spot } from '@/src/lib/spots';
import { setPendingLocation } from '@/src/lib/pendingLocation';
import { MapRegion, Place } from '@/src/types';
import { IconButton } from '@/src/components/ui';
import { CategoryRail, OwnerFilter, OwnerSwitch } from '@/src/components/map/MapFilters';
import { ClusterMarker, DraftMarker, SelectionLabel, SpotMarker } from '@/src/components/map/Markers';
import { SearchPanel, SearchPill } from '@/src/components/map/MapSearch';
import { PlaceSheet } from '@/src/components/map/PlaceSheet';
import { AreaSheet } from '@/src/components/map/AreaSheet';
import { DraftSheet } from '@/src/components/map/DraftSheet';
import { t } from '@/src/i18n';

// Istanbul, until the user's location or their own places are known
const INITIAL_REGION: MapRegion = {
  latitude: 41.0369,
  longitude: 28.985,
  latitudeDelta: 0.09,
  longitudeDelta: 0.06,
};

// The nearby endpoint accepts radii between 100 m and 50 km
const MIN_RADIUS_M = 100;
const MAX_RADIUS_M = 50_000;
const REGION_DEBOUNCE_MS = 400;

// The sheet floats: a little above the tab bar and in from the screen edges, so the map frames it
const SHEET_GAP = 10;
// Collapsed, the sheet shows just its handle and header; the header is measured so large text still fits
const HANDLE_HEIGHT = 25;
const PEEK_BOTTOM = 14;
const SHEET_MID = 0.46;
const SEARCH_HEIGHT = 46;
const FILTERS_HEIGHT = 44;

export default function MapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { status: locationStatus, coords, requestLocation } = useUserLocation();
  const {
    myPlaces,
    allPlaces,
    isFavorite,
    toggleFavorite,
    loading,
    loadedOnce,
    refreshMine,
    refreshFavorites,
    fetchFriendsNear,
  } = usePlaces();

  const mapRef = useRef<MapView>(null);
  const sheetRef = useRef<BottomSheet>(null);
  const [region, setRegion] = useState<MapRegion>(INITIAL_REGION);
  const [mapSize, setMapSize] = useState({ width: 0, height: 0 });
  const [owner, setOwner] = useState<OwnerFilter>('all');
  const [category, setCategory] = useState<Category | null>(null);
  const [selectedPlaceId, setSelectedPlaceId] = useState<number | null>(null);
  const [snapshot, setSnapshot] = useState<Spot | null>(null);
  const [foundPlaces, setFoundPlaces] = useState<Place[]>([]);
  const [draft, setDraft] = useState<Coordinates | null>(null);
  const [searching, setSearching] = useState(false);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [peekHeader, setPeekHeader] = useState(48);
  const sheetPosition = useSharedValue(0);

  const topOverlay = insets.top + 6 + SEARCH_HEIGHT + space.xs + FILTERS_HEIGHT;
  const sheetPeek = HANDLE_HEIGHT + space.xxs + peekHeader + PEEK_BOTTOM;
  const snapPoints = useMemo(() => [sheetPeek, `${SHEET_MID * 100}%`, '90%'], [sheetPeek]);
  // Apple's map logo and legal link must stay visible, so they follow the top of the sheet
  const sheetFrameHeight = mapSize.height - insets.top - SHEET_GAP;
  const sheetTop = (sheetIndex >= 1 ? sheetFrameHeight * SHEET_MID : sheetPeek) + SHEET_GAP;
  // The shadow is drawn outside the clipped sheet, so it follows the sheet's top edge
  const sheetShadowStyle = useAnimatedStyle(() => ({ top: sheetPosition.value }));

  // ── Data ────────────────────────────────────────────────────────────────

  const regionRef = useRef(region);
  regionRef.current = region;
  const lastQuery = useRef('');

  const loadFriendsInView = useCallback(
    (force = false) => {
      const r = regionRef.current;
      const radiusM = Math.round(Math.min(Math.max(regionRadius(r), MIN_RADIUS_M), MAX_RADIUS_M));
      // Requests go out rounded to about a kilometre (placesAPI), so moving within that adds nothing new
      const query = `${r.latitude.toFixed(2)},${r.longitude.toFixed(2)},${radiusM}`;
      if (!force && query === lastQuery.current) return;
      lastQuery.current = query;
      fetchFriendsNear(r.latitude, r.longitude, radiusM);
    },
    [fetchFriendsNear]
  );

  // Reload on focus, so places added or edited elsewhere show up right away
  useFocusEffect(
    useCallback(() => {
      refreshMine();
      refreshFavorites();
      loadFriendsInView(true);
    }, [refreshMine, refreshFavorites, loadFriendsInView])
  );

  // Ask the server only once the map has stopped moving
  useEffect(() => {
    const timer = setTimeout(() => loadFriendsInView(), REGION_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [region, loadFriendsInView]);

  // ── Camera ──────────────────────────────────────────────────────────────

  const moveTo = useCallback((target: MapRegion) => mapRef.current?.animateToRegion(target, 450), []);

  /** Centers a point in the part of the map the sheet leaves visible. */
  const focusOn = useCallback(
    (point: Coordinates, maxDelta = 0.03) => {
      const r = regionRef.current;
      const latitudeDelta = Math.min(r.latitudeDelta, maxDelta);
      const longitudeDelta = latitudeDelta * (r.longitudeDelta / r.latitudeDelta);
      moveTo({
        latitude: point.latitude - latitudeDelta * 0.17,
        longitude: point.longitude,
        latitudeDelta,
        longitudeDelta,
      });
    },
    [moveTo]
  );

  // First camera position: the user if we may know where they are, otherwise their own places
  const cameraSet = useRef(false);
  useEffect(() => {
    if (cameraSet.current) return;
    if (locationStatus === 'granted' && coords) {
      cameraSet.current = true;
      moveTo(regionAround(coords, 2500));
    } else if (locationStatus !== 'checking' && locationStatus !== 'granted' && loadedOnce) {
      cameraSet.current = true;
      const fit = regionForPoints(myPlaces);
      if (fit) moveTo(fit);
    }
  }, [locationStatus, coords, loadedOnce, myPlaces, moveTo]);

  // First launch: show the sheet halfway, so the user sees why Haritaly would like their location
  const explained = useRef(false);
  useEffect(() => {
    if (explained.current || locationStatus === 'checking') return;
    explained.current = true;
    if (locationStatus !== 'undetermined') return;
    // Give the sheet a moment to lay out before moving it
    const timer = setTimeout(() => sheetRef.current?.snapToIndex(1), 350);
    return () => clearTimeout(timer);
  }, [locationStatus]);

  // ── Places on the map ───────────────────────────────────────────────────

  const visiblePlaces = useMemo(() => {
    const byId = new Map<number, Place>();
    // A place found by searching shows until the map loads its area; from then on the fresh copy wins,
    // so an edit made since the search shows up
    for (const place of [...foundPlaces, ...allPlaces]) byId.set(place.id, place);
    return [...byId.values()].filter((p) => {
      const mine = p.userId === user?.id;
      if (owner === 'mine' && !mine) return false;
      if (owner === 'friends' && mine) return false;
      return !category || p.category === category;
    });
  }, [allPlaces, foundPlaces, owner, category, user?.id]);

  const spots = useMemo(() => groupIntoSpots(visiblePlaces, user?.id), [visiblePlaces, user?.id]);

  const selected = useMemo(() => {
    if (selectedPlaceId === null) return null;
    return spots.find((s) => s.places.some((p) => p.id === selectedPlaceId)) ?? snapshot;
  }, [spots, selectedPlaceId, snapshot]);

  const mapItems = useMemo(
    () => clusterSpots(spots, region, mapSize, selected?.key),
    [spots, region, mapSize, selected?.key]
  );

  const spotsInView = useMemo(() => spots.filter((s) => regionContains(region, s)), [spots, region]);

  // ── Interaction ─────────────────────────────────────────────────────────

  const select = useCallback(
    (spot: Spot, { move = true } = {}) => {
      haptics.selection();
      setDraft(null);
      setSelectedPlaceId(spot.primary.id);
      setSnapshot(spot);
      sheetRef.current?.snapToIndex(1);
      if (move) focusOn(spot);
    },
    [focusOn]
  );

  const clearSelection = useCallback(() => {
    setSelectedPlaceId(null);
    setSnapshot(null);
    setDraft(null);
    // Search results have done their job; the places loaded for the area take over
    setFoundPlaces([]);
    sheetRef.current?.snapToIndex(0);
  }, []);

  // A place of yours deleted elsewhere (from its page, say) leaves the map and the sheet, instead of staying
  // on as a copy kept from a search or from the moment it was selected
  useEffect(() => {
    if (!loadedOnce) return;
    const kept = new Set(myPlaces.map((p) => p.id));
    const deleted = (p: Place) => p.userId === user?.id && !kept.has(p.id);
    setFoundPlaces((prev) => (prev.some(deleted) ? prev.filter((p) => !deleted(p)) : prev));
    if (snapshot && deleted(snapshot.primary)) clearSelection();
  }, [myPlaces, loadedOnce, user?.id, snapshot, clearSelection]);

  const handleMapPress = (event: MapPressEvent) => {
    // On iOS a marker tap also reaches the map; only taps on empty map clear the selection
    if ((event.nativeEvent as { action?: string }).action === 'marker-press') return;
    if (selectedPlaceId !== null || draft) clearSelection();
  };

  const handleLongPress = (event: LongPressEvent) => {
    haptics.tap();
    setSelectedPlaceId(null);
    setSnapshot(null);
    setDraft(event.nativeEvent.coordinate);
    sheetRef.current?.snapToIndex(1);
  };

  const zoomInto = (items: Spot[]) => {
    const fit = regionForPoints(items, 1.8, 250);
    if (fit) moveTo(fit);
  };

  const locate = async () => {
    const position = await requestLocation();
    if (position) moveTo(regionAround(position, 1500));
  };

  const openAddPlace = (point?: Coordinates, address?: string | null) => {
    if (point) setPendingLocation({ ...point, address: address ?? null });
    router.push({ pathname: '/add-place', params: point ? { from: 'map' } : {} });
    if (point) clearSelection();
  };

  const openDetails = (place: Place) => router.push({ pathname: '/place-details', params: { placeId: place.id } });

  // Sheet title when filters are on: "Your cafés", "Places from people you follow", "Parks"
  const filterLabel =
    category || owner !== 'all'
      ? t.map.filterTitle(owner, category ? categoryPlural(category) : t.categories.allPlural)
      : null;

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={INITIAL_REGION}
        onLayout={(e) => setMapSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
        onRegionChangeComplete={setRegion}
        onPress={handleMapPress}
        onLongPress={handleLongPress}
        // Apple's muted style keeps streets, parks and water legible while letting the markers lead
        mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
        showsPointsOfInterest={false}
        // Only after permission is granted; otherwise the map itself would trigger the system prompt
        showsUserLocation={locationStatus === 'granted'}
        showsMyLocationButton={false}
        showsCompass
        showsScale={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        // Keeps the Apple Maps logo, the legal link and the compass clear of the search bar and the sheet
        mapPadding={{ top: topOverlay + 56, right: 0, bottom: sheetTop + 4, left: 0 }}
        legalLabelInsets={{ top: 0, right: 0, bottom: sheetTop + 6, left: 14 }}
        userInterfaceStyle="light"
      >
        {mapItems.map((item) =>
          item.kind === 'cluster' ? (
            <ClusterMarker key={item.cluster.key} cluster={item.cluster} onPress={() => zoomInto(item.cluster.spots)} />
          ) : (
            <SpotMarker
              key={item.spot.key}
              spot={item.spot}
              selected={item.spot.key === selected?.key}
              favorite={isFavorite(item.spot.primary.id)}
              onPress={() => select(item.spot)}
            />
          )
        )}
        {selected && <SelectionLabel key={`label-${selected.key}`} spot={selected} />}
        {draft && <DraftMarker coordinate={draft} />}
      </MapView>

      {/* Search and filters float over the map */}
      <View style={[styles.top, { paddingTop: insets.top + 6 }]} pointerEvents="box-none">
        <View style={styles.searchRow}>
          <SearchPill onPress={() => setSearching(true)} />
          <IconButton
            icon="add"
            variant="glass"
            size={SEARCH_HEIGHT}
            iconSize={24}
            accessibilityLabel={t.map.addPlace}
            onPress={() => openAddPlace()}
          />
        </View>
        <View style={styles.filters}>
          <OwnerSwitch value={owner} onChange={setOwner} />
          <View style={styles.filterDivider} />
          <CategoryRail value={category} onChange={setCategory} />
        </View>
      </View>

      <View style={[styles.controls, { top: topOverlay + space.sm }]} pointerEvents="box-none">
        <IconButton
          icon={locationStatus === 'granted' ? 'navigate' : 'navigate-outline'}
          variant="glass"
          size={44}
          iconSize={20}
          accessibilityLabel={t.map.showMyLocation}
          onPress={locate}
        />
      </View>

      {/* A floating card: clipped a little above the tab bar so all four corners stay rounded */}
      <View style={[styles.sheetFrame, { top: insets.top }]} pointerEvents="box-none">
        <Animated.View style={[styles.sheetShadow, sheetShadowStyle]} pointerEvents="none" />
        <View style={styles.sheetClip} pointerEvents="box-none">
          <BottomSheet
            ref={sheetRef}
            index={0}
            snapPoints={snapPoints}
            onChange={setSheetIndex}
            animatedPosition={sheetPosition}
            enableDynamicSizing={false}
            enablePanDownToClose={false}
            backgroundStyle={styles.sheetBackground}
            handleIndicatorStyle={styles.handle}
            accessibilityLabel={t.map.places}
          >
            <BottomSheetScrollView contentContainerStyle={styles.sheetContent} showsVerticalScrollIndicator={false}>
              {draft ? (
                <DraftSheet
                  coordinate={draft}
                  onAdd={(address) => openAddPlace(draft, address)}
                  onCancel={clearSelection}
                />
              ) : selected ? (
                <PlaceSheet
                  spot={selected}
                  myId={user?.id}
                  userCoords={locationStatus === 'granted' ? coords : null}
                  isFavorite={isFavorite}
                  onToggleFavorite={toggleFavorite}
                  onOpenDetails={openDetails}
                  onOpenPerson={(userId) => router.push({ pathname: '/person', params: { userId } })}
                  onBlocked={() => {
                    clearSelection();
                    loadFriendsInView(true);
                  }}
                  onClose={clearSelection}
                />
              ) : (
                <AreaSheet
                  spots={spotsInView}
                  totalInView={spotsInView.length}
                  loading={loading}
                  origin={locationStatus === 'granted' && coords ? coords : region}
                  nearUser={locationStatus === 'granted' && !!coords && regionContains(region, coords)}
                  locationStatus={locationStatus}
                  onLocationContinue={() => (locationStatus === 'denied' ? Linking.openSettings() : locate())}
                  onSelect={(spot) => select(spot)}
                  isFavorite={isFavorite}
                  filterLabel={filterLabel}
                  onHeaderLayout={(height) =>
                    setPeekHeader((prev) => (Math.abs(prev - height) < 1 ? prev : Math.ceil(height)))
                  }
                />
              )}
            </BottomSheetScrollView>
          </BottomSheet>
        </View>
      </View>

      {searching && (
        <SearchPanel
          top={insets.top + 6}
          myId={user?.id}
          onClose={() => setSearching(false)}
          onSelectPlace={(place) => {
            setSearching(false);
            setFoundPlaces((prev) => [...prev.filter((p) => p.id !== place.id), place]);
            // Filters could hide the result, so clear them
            setOwner('all');
            setCategory(null);
            const [spot] = groupIntoSpots([place], user?.id);
            select(spot, { move: false });
            focusOn(place, 0.02);
          }}
          onGoTo={(point) => {
            setSearching(false);
            clearSelection();
            moveTo(regionAround(point, 1500));
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  top: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: screenPadding - 6,
  },
  filters: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    marginTop: space.xs,
    paddingLeft: screenPadding - 6,
    height: FILTERS_HEIGHT,
  },
  filterDivider: {
    width: StyleSheet.hairlineWidth,
    height: 22,
    backgroundColor: 'rgba(41, 45, 43, 0.25)',
  },
  controls: {
    position: 'absolute',
    right: screenPadding - 6,
  },
  sheetFrame: {
    position: 'absolute',
    left: SHEET_GAP,
    right: SHEET_GAP,
    bottom: SHEET_GAP,
  },
  sheetShadow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.sheet,
    borderCurve: 'continuous',
    boxShadow: shadow.raised,
  },
  sheetClip: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
    borderRadius: radius.sheet,
    borderCurve: 'continuous',
  },
  sheetBackground: {
    backgroundColor: colors.surface,
    borderRadius: radius.sheet,
    borderCurve: 'continuous',
  },
  handle: {
    backgroundColor: palette.stoneDeep,
    width: 38,
    height: 5,
  },
  sheetContent: {
    paddingHorizontal: screenPadding,
    paddingTop: space.xxs,
    paddingBottom: space.xxxl,
  },
});
