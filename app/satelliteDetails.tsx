import FavouriteButton from "@/components/FavouriteButton";
import { SatelliteInfo } from '@/components/SatelliteInfo';
import { SatellitePasses } from '@/components/SatellitePasses';
import { SatellitePassViewField } from '@/components/SatellitePassViewField';
import { useDrizzleDB } from "@/DB/Drizzle-Provider";
import { SatelliteCatalogue } from "@/DB/schema";
import { useSatelliteTracking } from '@/hooks/useSatelliteTracking';
import { isSatelliteInFavourites, toggleFavouriteSatellite } from "@/services/favouriteSatellites";
import { computeSatellitePassesForSatellite } from '@/services/satellitePassService';
import {getSettings, setSettings} from "@/services/settingServices";
import { SatellitePass } from '@/types/satellite';
import { DEFAULT_USER_SETTINGS, USER_SETTINGS } from "@/types/Settings";
import { Ionicons, MaterialIcons } from '@expo/vector-icons'; // Add this import
import { eq } from "drizzle-orm";
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import React, {
    ActivityIndicator,
    Modal,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View
} from 'react-native';
import { DropdownSelect } from "react-native-input-select";
import RefreshApplicationModal from "@/app/modals/RefreshApplicationModals";

export const navigationOptions = {
  headerShown: false,
};

function isGeostationaryFromOrbitalData({
  period,
  inclination,
  apogee,
  perigee,
}: {
  period: number | null;
  inclination: number | null;
  apogee: number | null;
  perigee: number | null;
}): boolean {
  if (period == null) return false;

  const isPeriodOk = Math.abs(period - 1436) < 10;
  return isPeriodOk;
}
// Assumes we are given the aos0 and los0
function isTargetPass(pass: SatellitePass, targetAos: string, targetLos: string) {
    const TIME_TOLERANCE_MS = 5000; // 5 second tolerance
    const passAosTime = new Date(pass.aos0).getTime();
    const passLosTime = new Date(pass.los0).getTime();
    const targetAosTime = new Date(targetAos).getTime();
    const targetLosTime = new Date(targetLos).getTime();

    return (
      Math.abs(passAosTime - targetAosTime) <= TIME_TOLERANCE_MS &&
      Math.abs(passLosTime - targetLosTime) <= TIME_TOLERANCE_MS
    );
  };



export default function SatelliteDetails() {
  const router = useRouter();
  const { id , passAos, passLos} = useLocalSearchParams<{
      id: string,
      passAos?: string;
      passLos?: string; }>();
  const noradId = parseInt(id);
  const { satelliteData, loading } = useSatelliteTracking(noradId);
  const db = useDrizzleDB();
  const [isFavourite, setIsFavourite] = useState<boolean>(false);

  const [showSettingsDropdown, setShowSettingsDropdown] = useState(false);
  const [showElevationInput, setShowElevationInput] = useState(false);
  const [newElevation, setNewElevation] = useState('');
  const [showMode, setShowMode] = useState('X');



  const [passes, setPasses] = useState<SatellitePass[]>([]);
  const [calculating, setCalculating] = useState(false);
  const [viewingPassId, setViewingPassId] = useState<number>(0); // 0 = none selected
  const [settings, setCurrentSettings] = useState<USER_SETTINGS>(DEFAULT_USER_SETTINGS);
  const [foundPassCount, setFoundPassCount] = useState(0);
  const [geosynchronous, setGeosynchronous] = useState<
    string>("N/A")
  const [menuVisible, setMenuVisible] = useState(false); // Add this state
  const [passFound, setPassFound] = useState(false); // Track if target pass was found
  const changedRef = useRef(false);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("");

  async function toggleFavourite(){
      await toggleFavouriteSatellite(noradId, db);
      setIsFavourite(isSatelliteInFavourites(noradId, db));
  }


  useEffect(() => {
    const sat = db.select({
      period: SatelliteCatalogue.period,
      inclination: SatelliteCatalogue.inclination,
      apogee: SatelliteCatalogue.apogee,
      perigee: SatelliteCatalogue.perigee
    }
    ).from(SatelliteCatalogue)
      .where(
        eq(SatelliteCatalogue.noradCatId, noradId)
      ).get()

    if (sat) {
      const isGEO = isGeostationaryFromOrbitalData(sat) ? "Yes" : "No";
      setGeosynchronous(isGEO);
    } else {
      setGeosynchronous("Unknown");
    }


    setIsFavourite(isSatelliteInFavourites(noradId, db))
    }, []);


  const immediatePassIndex = (pass: SatellitePass, now: Date) => {
      const aos = new Date(pass.aos);
      const los = new Date(pass.los);
      return (aos <= now && now <= los) || aos > now;
    };

  const findTargetPassIndex = (passes: SatellitePass[], targetAos: string, targetLos: string) => {
    return passes.findIndex(pass => isTargetPass(pass, targetAos, targetLos));
  };

  // Load satellite passes
  useEffect(() => {
      const signal = {cancelled : false}
    async function loadPasses() {
      setCalculating(true);
      const settings = await getSettings();
      setCurrentSettings(settings);
      const daysLookAhead = (settings).DAYS_TO_LOOK_AHEAD;
      const computed = await computeSatellitePassesForSatellite(
          db,
          noradId,
          daysLookAhead,
          (pass) => {
              if ((pass.length) % 5 == 0|| pass.length == 3){
                  setPasses(pass);
                  if (!changedRef.current) {
                  // If target pass is provided, try to find it
                  if (passAos && passLos && !passFound) {
                    const targetIndex = findTargetPassIndex(pass, passAos, passLos);
                    if (targetIndex !== -1) {
                      setViewingPassId(targetIndex + 1); // 1-indexed
                      setPassFound(true);
                      changedRef.current = true;
                    }
                  } else if (!passAos && !passLos) {
                    // No target pass provided, use default behavior
                    const now = new Date();
                    const firstUpcomingIndex = pass.findIndex(p => immediatePassIndex(p, now));

                    setViewingPassId(prev => firstUpcomingIndex !== -1 ? firstUpcomingIndex + 1 : prev);
                  }
                }
                setFoundPassCount(pass.length);
              }
          },  // Progress callback
          signal, // STOPS computation to make resources available
      );


      setPasses(computed);
      if (computed.length > 0) {
          if (!changedRef.current && passAos && passLos && !passFound) {
              const targetIndex = findTargetPassIndex(computed, passAos, passLos);
              if (targetIndex !== -1) {
                  setViewingPassId(targetIndex + 1); // 1-indexed
                  setPassFound(true);
                  changedRef.current = true;
              }
          }
          if (!changedRef.current) {
                const now = new Date();
                const firstUpcomingIndex = computed.findIndex(pass => immediatePassIndex(pass, now));
                setViewingPassId(prev => firstUpcomingIndex !== -1 ? firstUpcomingIndex + 1 : (prev !== 0 ? prev : 1));
          }
      }
      setCalculating(false);
    }
    if (!loading){
        loadPasses();
  }
    return () => {signal.cancelled = true;}; // cancels calcs if exit screen
  }, [noradId, loading]);

  if (loading ||
      (calculating && passes.length < 3) ||
      (passAos && passLos && !passFound && calculating)) return <ActivityIndicator style={{ flex: 1, backgroundColor: '#1B263B'}} size="large"/>;
  if (!satelliteData?.name && !loading) return <Text style={{ flex: 1 }}>Satellite not found</Text>;

  const currentPass = passes[viewingPassId - 1]; // 1-indexed

  return (
    <ScrollView style={{ flex: 1, padding: 0, backgroundColor: '#1B263B' }}>
      <RefreshApplicationModal visible={showModal} message={name}></RefreshApplicationModal>
      {/* Top header containing back + options wrapped in a single clickable area */}
      <Pressable
        onPress={() => setMenuVisible(true)} // parent button action (child buttons still handle their own presses)
        android_ripple={{ color: 'rgba(255,255,255,0.04)' }}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 10,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: '#232d44',
          borderRadius: 0,
          paddingTop: 46,
          paddingBottom: 6,
          paddingHorizontal: 16,
          shadowColor: '#000',
          shadowOpacity: 0.25,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 6 },
          elevation: 10,
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            // keep touch target but make button blend with section background
            backgroundColor: 'transparent',
            paddingVertical: 6,
            paddingHorizontal: 12,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: '#bfc8e6',
          }}
        >
          <Text style={{ color: '#bfc8e6', fontWeight: '600', fontSize: 16 }}>← Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setMenuVisible(true)}
          style={{
            // blend button with section background as well
            backgroundColor: 'transparent',
            paddingVertical: 6,
            paddingHorizontal: 12,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: '#bfc8e6',
          }}
        >
          <MaterialIcons name="more-vert" size={22} color="#bfc8e6" />
        </TouchableOpacity>
      </Pressable>

      {/* Pop-out Section Modal */}
        <Modal
          transparent
          visible={menuVisible}
          animationType="fade"
          onRequestClose={() => setMenuVisible(false)}
        >
          <TouchableWithoutFeedback onPress={() => setMenuVisible(false)}>
            <View
              style={{
                flex: 1,
                backgroundColor: 'rgba(0,0,0,0.2)',
              }}
            >
              <TouchableWithoutFeedback>
                <View
                  style={{
                    position: 'absolute',
                    top: 40,
                    right: 16,
                    flexDirection: 'row',
                    zIndex: 20,
                  }}
                >
                  <View
                    style={{
                      backgroundColor: '#202a3c',
                      borderRadius: 12,
                      flexDirection: 'row',
                      paddingVertical: 6,
                      paddingHorizontal: 3,
                      elevation: 8,
                      shadowColor: '#000',
                      shadowOpacity: 0.2,
                      shadowRadius: 8,
                      shadowOffset: { width: 0, height: 2 },
                    }}
                  >
                    {/* ⚙️ Settings Button */}
                    <Pressable
                      onPress={() => setShowSettingsDropdown((prev) => !prev)}
                      style={{
                        marginHorizontal: 2,
                        padding: 8,
                        borderRadius: 8,
                        backgroundColor: '#26334d',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      android_ripple={{ color: '#415A77' }}
                    >
                      <Ionicons name="settings-outline" size={24} color="#FFFFFF" />
                    </Pressable>

                    {/* ⭐ Favourite */}
                    <FavouriteButton
                      noradCatId={noradId}
                      isFavourite={isFavourite}
                      onToggle={toggleFavourite}
                      style={{
                        marginHorizontal: 2,
                        padding: 8,
                        borderRadius: 8,
                        backgroundColor: '#26334d',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    />
                  </View>

                  {/* ⚙️ Dropdown for settings options */}
                  {showSettingsDropdown && (
                    <View
                      style={{
                        position: 'absolute',
                        top: 40,
                        right: 0,
                        backgroundColor: '#26334d',
                        borderRadius: 10,
                        paddingVertical: 6,
                        marginTop: 10,
                        paddingHorizontal: 10,
                        shadowColor: '#000',
                        shadowOpacity: 0.3,
                        shadowRadius: 10,
                        elevation: 10,
                      }}
                    >
                      <TouchableOpacity
                        onPress={() => {
                          setShowSettingsDropdown(false);
                          setMenuVisible(false);
                          setShowElevationInput(true);
                        }}
                        style={{paddingVertical: 10}}
                      >
                        <Text style={{ color: '#fff', fontSize: 15 }}>
                          Change Minimum Elevation
                        </Text>
                      </TouchableOpacity>

                      {showMode === 'X' ? (
                      <TouchableOpacity
                        onPress={() => {
                          setShowMode('0');
                          setShowSettingsDropdown(false);
                          setMenuVisible(false);
                        }}
                        style={{ paddingVertical: 8 }}
                      >
                        <Text style={{ color: '#fff', fontSize: 15 }}>Start Pass from 0°</Text>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        onPress={() => {
                          setShowMode('X');
                          setShowSettingsDropdown(false);
                          setMenuVisible(false);
                        }}
                        style={{ paddingVertical: 8 }}
                      >
                        <Text style={{ color: '#fff', fontSize: 15 }}>
                          Start Pass from {settings.MIN_ELEVATION}°
                        </Text>
                      </TouchableOpacity>
                    )}
                    </View>
                  )}
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
        {/* Change Minimum Elevation Modal */}
        <Modal
          transparent
          visible={showElevationInput}
          animationType="fade"
          onRequestClose={() => setShowElevationInput(false)}
        >
          <TouchableWithoutFeedback onPress={() => setShowElevationInput(false)}>
              <View
                style={{
                  flex: 1,
                  justifyContent: 'center',
                  alignItems: 'center',
                  backgroundColor: 'rgba(0,0,0,0.5)',
                }}
              >
                <View
                  style={{
                    backgroundColor: '#232C48',
                    borderRadius: 12,
                    padding: 30,
                    width: '80%',
                    maxWidth: 320,
                    alignItems: "center"
                  }}
                >
                  <Text
                    style={{
                      color: '#fff',
                      fontSize: 16,
                      fontWeight: '600',
                      marginBottom: 12,
                      textAlign: "center"
                    }}
                  >
                    Enter new minimum elevation (°)
                  </Text>

                  <View style={{ width: '100%', alignItems: 'flex-start' }}>
                    <TextInput
                      value={newElevation}
                      onChangeText={(text) => {
                        const filtered = text.replace(/[^0-9]/g, '');
                        setNewElevation(filtered);
                      }}
                      placeholder={`${settings.MIN_ELEVATION}`}
                      placeholderTextColor="#8994b6"
                      keyboardType="numeric"
                      style={{
                        borderWidth: 1,
                        borderColor: '#8994b6',
                        borderRadius: 8,
                        color: '#fff',
                        padding: 10,
                        fontSize: 16,
                        marginBottom: 4,
                        width: "100%",
                      }}
                    />
                    <Text style={{ color: '#8994b6', fontSize: 12, marginBottom: 16 }}>
                      Minimum: 6°
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%', gap: 12 }}>
                    <TouchableOpacity
                      onPress={() => setShowElevationInput(false)}
                      style={{
                        flex: 1,
                        borderWidth: 2,
                        borderColor: '#BFC5D6',
                        borderRadius: 32,
                        paddingVertical: 10,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: 'transparent',
                      }}
                    >
                      <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16, letterSpacing: 0.5 }}>
                          Cancel
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={async () => {
                        const value = parseInt(newElevation, 10);
                        if (!newElevation || value < 6 || value > 90) return;

                        const updated = { ...settings, MIN_ELEVATION: value };
                        setMenuVisible(false);
                        setShowElevationInput(false);
                        await setSettings(updated, db, setShowModal, setName);
                        setShowElevationInput(false);

                        // reload same screen with same pass
                        router.replace({
                          pathname: `/satelliteDetails`,
                          params: {
                            id: noradId,
                            passAos: currentPass.aos,
                            passLos: currentPass.los,
                          },
                        });

                        setNewElevation('');
                      }}
                      disabled={!newElevation || parseInt(newElevation, 10) < 6 || parseInt(newElevation) > 90}
                      style={{
                        flex: 1,
                        borderWidth: 2,
                        borderColor: (!newElevation || parseInt(newElevation, 10) < 6 || parseInt(newElevation) > 90)
                          ? '#8994b6'
                          : '#BFC5D6',
                        borderRadius: 32,
                        paddingVertical: 10,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: 'transparent',
                        opacity: (!newElevation || parseInt(newElevation, 10) < 6 || parseInt(newElevation) > 90) ? 0.5 : 1,
                      }}
                        >
                      <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16, letterSpacing: 0.5 }}>
                        Save
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
        </Modal>


      <View style={{ paddingTop: 94, paddingBottom: 12 }}>
        <Text
          style={{
            fontSize: 24,
            fontWeight: 'bold',
            textAlign: 'center',
            color: '#fff',
            marginBottom: 4,
          }}
        >
          {satelliteData.name}
        </Text>
        <Text
          style={{
            fontSize: 15,
            textAlign: 'center',
            color: '#bfc8e6',
            fontWeight: '600',
            marginBottom: 2,
          }}
        >
          Norad ID: {satelliteData.noradId}
        </Text>
      </View>

      {/* Render SatellitePassViewField only if current pass and TLE exist */}
      {currentPass && satelliteData && (
        <View style={{ marginLeft: 16, marginRight: 16 }}>
          <SatellitePassViewField
            ViewingPassId={viewingPassId}
            start={showMode == "X" ? new Date(currentPass.aos) : new Date(currentPass.aos0)}
            end={showMode == "X" ? new Date(currentPass.los) : new Date(currentPass.los0)}
            tle1={satelliteData.tle1}
            tle2={satelliteData.tle2}
            resolution={20}
          />
        </View>
      )}
        {/* Display a loading status*/}
      {calculating && (<View style={{ paddingBottom: 5, alignItems: 'center' }}>
          <ActivityIndicator size="small" color="#bfc8e6" />
          <Text style={{ color: '#bfc8e6', marginTop: 8 }}>
            Calculating passes...
          </Text>
        </View>)}

      {/* Pass navigation */}
      {passes.length > 0 && (
        <View style={{ alignItems: "center", marginVertical: 0 }}>
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
            <TouchableOpacity
              disabled={viewingPassId <= 1}
              onPress={() => {
                  setViewingPassId(viewingPassId - 1);
                  changedRef.current = true;

              }
              }
              style={{
                padding: 8,
                marginHorizontal: 12,
                borderRadius: 6,
                backgroundColor: viewingPassId > 1 ? "#26334d" : "#232d44",
                borderWidth: 1,
                borderColor: '#8994b6ff',
                shadowColor: '#000',
                shadowOpacity: 0.2,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 6 },
                elevation: 8,
              }}
            >
              <Text style={{ color: "#bfc8e6", fontWeight: "600" }}>◀ Prev</Text>
            </TouchableOpacity>

            <Text style={{
              fontSize: 16,
              color: "#bfc8e6",
              fontWeight: "600",
            }}>
              {`Pass ${viewingPassId} of ${passes.length}`}
            </Text>

            <TouchableOpacity
              disabled={viewingPassId >= passes.length}
              onPress={() => {
                  setViewingPassId(viewingPassId + 1);
                  changedRef.current = true;
              }
              }
              style={{
                padding: 8,
                marginHorizontal: 12,
                borderRadius: 6,
                backgroundColor: viewingPassId < passes.length ? "#26334d" : "#232d44",
                borderWidth: 1,
                borderColor: '#8994b6ff',
                shadowColor: '#000',
                shadowOpacity: 0.2,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 6 },
                elevation: 8,
              }}
            >
              <Text style={{ color: "#bfc8e6", fontWeight: "600" }}>Next ▶</Text>
            </TouchableOpacity>
          </View>

          {/* Dropdown to jump to a pass */}
          <View style={{ width: "80%", maxWidth: 400, marginBottom: 12 }}>
            <DropdownSelect
              options={passes.map((pass, index) => ({
                label: `Pass ${index + 1}: ${new Date(pass.aos).toLocaleTimeString()} → ${new Date(pass.los).toLocaleTimeString()}`,
                value: index + 1,
              }))}
              selectedValue={viewingPassId}
              onValueChange={(value) => {
                  setViewingPassId(Number(value));
                  changedRef.current = true;
              }}
              primaryColor="#007AFF"
              dropdownStyle={{
                borderColor: "#8994b6ff",
                borderWidth: 2,
                borderRadius: 8,
                marginTop: 5,
                minHeight: 40,
                paddingHorizontal: 12,
                paddingVertical: 8,
                backgroundColor: "#202a3c",
                shadowColor: '#000',
                shadowOpacity: 0.3,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 6 },
                elevation: 8,
              }}
              dropdownIconStyle={{
                top: "50%",
              }}
              selectedItemStyle={{
                color: "#ffffff",
              }}
              placeholder="Select a pass"
              placeholderStyle={{
                fontSize: 14,
                color: "#ffffff",
              }}
              isSearchable={true}
              searchControls={{
                textInputStyle: {
                  fontSize: 14,
                  minHeight: 50,
                  color: "#ffffff",
                  backgroundColor: "#202a3c",
                  shadowColor: '#000',
                  shadowOpacity: 0.1,
                  shadowRadius: 8,
                  elevation: 3,
                  borderRadius: 8,
                },
                textInputContainerStyle: {
                  backgroundColor: "#202a3c",
                  shadowColor: '#000',
                  shadowOpacity: 0.1,
                  shadowRadius: 8,
                  elevation: 3,
                  borderRadius: 8,
                },
                textInputProps: {
                  placeholder: "Search passes...",
                  placeholderTextColor: "#bfc8e6",
                },
              }}
              checkboxControls={{
                checkboxLabelStyle: {
                  fontSize: 14,
                  flex: 1,
                  flexWrap: "wrap",
                  width: "100%",
                  maxHeight: 36,
                  lineHeight: 18,
                  color: "#bfc8e6",
                },
                checkboxStyle: {
                  backgroundColor: "#232d44",
                  borderColor: "#bfc8e6",
                  borderRadius: 999,
                },
                checkboxUnselectedColor: "#232d44",
              }}
              modalControls={{
                modalOptionsContainerStyle: {
                  paddingHorizontal: 0,
                  backgroundColor: "#202a3c",
                },
              }}
            />
          </View>
        </View>
      )}

      {/* Fallback if no passes */}
      {passes.length === 0 && !calculating && (
        <Text style={{
          textAlign: 'center',
          marginTop: 16,
          color: "#bfc8e6",
          fontStyle: "italic",
        }}>
          No upcoming passes available
        </Text>
      )}
      <Text style={{ fontSize: 24, fontWeight: 'bold', marginVertical: 18, color: '#fff', textAlign: 'center', }}>
        Live Satellite Info
      </Text>
      <SatelliteInfo data={satelliteData} geosynchronous={geosynchronous} />

      {/* List of passes */}
      <SatellitePasses
        passes={passes}
        minElevation={settings.MIN_ELEVATION}
        calculating={calculating}
        viewingPassId={viewingPassId}
        passesFound={foundPassCount}
      />
    </ScrollView>
  );
}
