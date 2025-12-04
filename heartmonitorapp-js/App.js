import 'react-native-gesture-handler';
import React, { useEffect, useState, useRef } from "react";
import { View, Text, StyleSheet, Button, Vibration } from "react-native";
import Slider from '@react-native-community/slider';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { sendHeartData } from "./HeartMonitorService";
import HistoryScreen from "./HistoryScreen";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import Toast from 'react-native-toast-message';

function HomeScreen({ navigation }) {
  const [bpm, setBpm] = useState(0);
  const [zone, setZone] = useState("rest");
  const [status, setStatus] = useState("connecting...");
  const [intervalSeconds, setIntervalSeconds] = useState(30);
  const isSyncing = useRef(false); // 🛑 захист від дублювання синхронізації

  // ------------------- Генерація випадкового пульсу -------------------
  function generateHeartRate() {
    const randomBpm = Math.floor(Math.random() * (160 - 60) + 60);
    let newZone = "rest";
    if (randomBpm < 90) newZone = "rest";
    else if (randomBpm < 130) newZone = "training";
    else newZone = "high";
    return { randomBpm, newZone };
  }

  // ------------------- Збереження офлайн -------------------
  async function saveHeartDataOffline(bpm, zone) {
    try {
      const existing = await AsyncStorage.getItem("heartData");
      const data = existing ? JSON.parse(existing) : [];
      const newEntry = { bpm, zone, timestamp: new Date().toISOString() };
      data.push(newEntry);
      await AsyncStorage.setItem("heartData", JSON.stringify(data));
      console.log("💾 Дані збережено локально:", newEntry);
    } catch (error) {
      console.error("Помилка при збереженні офлайн:", error);
    }
  }

  // ------------------- Відправка або кешування -------------------
  async function trySendOrCache(bpm, zone) {
    const state = await NetInfo.fetch();
    if (state.isConnected) {
      await sendHeartData(bpm, zone);
    } else {
      await saveHeartDataOffline(bpm, zone);
    }
  }

  // ------------------- Синхронізація після відновлення мережі -------------------
  async function syncCachedData() {
    if (isSyncing.current) return; // 🧠 запобігаємо дублюванню
    isSyncing.current = true;

    try {
      const cached = await AsyncStorage.getItem("heartData");
      if (cached) {
        const data = JSON.parse(cached);
        if (data.length > 0) {
          console.log(`🔁 Синхронізуємо ${data.length} записів...`);
          for (let item of data) {
            await sendHeartData(item.bpm, item.zone);
          }
          await AsyncStorage.removeItem("heartData"); // очищаємо після синхронізації
          Toast.show({
            type: 'success',
            text1: '✅ Дані синхронізовано із сервером',
            position: 'top',
            visibilityTime: 3000,
          });
        }
      }
    } catch (error) {
      console.error("Помилка синхронізації:", error);
    } finally {
      isSyncing.current = false;
    }
  }

  // ------------------- Перевірка критичного пульсу -------------------
  function checkCritical(bpm) {
    if (bpm < 60 || bpm > 140) {
      Toast.show({
        type: 'error',
        text1: '⚠️ Critical Heart Rate!',
        text2: `Current BPM: ${bpm}`,
        position: 'top',
        visibilityTime: 3000,
      });
      Vibration.vibrate([0, 500, 200, 500]);
    }
  }

  // ------------------- Основна логіка -------------------
  useEffect(() => {
    setStatus("connected ✅");

    const unsubscribe = NetInfo.addEventListener(state => {
      if (state.isConnected) {
        syncCachedData();
      }
    });

    const interval = setInterval(() => {
      const { randomBpm, newZone } = generateHeartRate();
      setBpm(randomBpm);
      setZone(newZone);
      trySendOrCache(randomBpm, newZone);
      checkCritical(randomBpm);
    }, intervalSeconds * 1000);

    return () => {
      clearInterval(interval);
      unsubscribe();
    };
  }, [intervalSeconds]);

  const isCritical = bpm < 60 || bpm > 140;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>💓 Heart Monitor</Text>
      <Text style={[styles.value, isCritical && { color: "red" }]}>{bpm} BPM</Text>
      <Text style={styles.zone}>Zone: {zone}</Text>
      <Text style={styles.status}>Status: {status}</Text>

      <Text style={{ marginTop: 20 }}>
        Інтервал відправки даних: {intervalSeconds} сек
      </Text>

      <Slider
        style={{ width: 200, height: 40, marginVertical: 10 }}
        minimumValue={5}
        maximumValue={60}
        step={5}
        value={intervalSeconds}
        onValueChange={setIntervalSeconds}
        minimumTrackTintColor="#1EB1FC"
        maximumTrackTintColor="#000000"
      />

      <Button title="View History" onPress={() => navigation.navigate("History")} />
    </View>
  );
}

const Stack = createStackNavigator();

export default function App() {
  return (
    <>
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="History" component={HistoryScreen} />
        </Stack.Navigator>
      </NavigationContainer>
      <Toast />
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20 },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 10 },
  value: { fontSize: 40, color: "crimson" },
  zone: { fontSize: 20, marginTop: 5 },
  status: { fontSize: 14, marginTop: 20, color: "gray" },
});
