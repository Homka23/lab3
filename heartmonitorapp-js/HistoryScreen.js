// HistoryScreen.js
import React, { useEffect, useState } from "react";
import { ScrollView, Text, Button, View, StyleSheet } from "react-native";
import { ref, onValue } from "firebase/database";
import { db } from "./firebaseConfig";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

export default function HistoryScreen() {
  const [data, setData] = useState([]);
  const [stats, setStats] = useState({ min: 0, max: 0, avg: 0 });

  // Отримання історичних даних з Firebase
  useEffect(() => {
    const dbRef = ref(db, "users/user1/heart_data");
    const unsubscribe = onValue(dbRef, (snapshot) => {
      const val = snapshot.val() || {};
      const entries = Object.entries(val);
      setData(entries);

      // Обчислення статистики
      if (entries.length > 0) {
        const bpmValues = entries.map(([_, v]) => v.bpm);
        const min = Math.min(...bpmValues);
        const max = Math.max(...bpmValues);
        const avg = Math.round(bpmValues.reduce((a, b) => a + b, 0) / bpmValues.length);
        setStats({ min, max, avg });
      } else {
        setStats({ min: 0, max: 0, avg: 0 });
      }
    });

    return () => unsubscribe();
  }, []);

  // Експорт даних у CSV
  async function exportDataToFile(data) {
    if (data.length === 0) {
      alert("❌ No data to export!");
      return;
    }

    const csv = data
      .map(([t, v]) => `${new Date(+t).toLocaleString()},${v.bpm},${v.zone}`)
      .join("\n");

    try {
      // Створюємо шлях файлу
      const path = FileSystem.documentDirectory + "heart_data.csv";

      // Записуємо CSV
      await FileSystem.writeAsStringAsync(path, csv, { encoding: FileSystem.EncodingType.UTF8 });

      // Використовуємо Sharing для відкриття/поділу файлу
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(path);
      } else {
        alert(`📁 Data saved to:\n${path}`);
      }
    } catch (error) {
      console.error("Export failed:", error);
      alert("❌ Export failed, see console for details.");
    }
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>📈 Heart Rate History</Text>

      <View style={styles.stats}>
        <Text style={styles.statText}>Min: {stats.min} BPM</Text>
        <Text style={styles.statText}>Max: {stats.max} BPM</Text>
        <Text style={styles.statText}>Avg: {stats.avg} BPM</Text>
      </View>

      <Button title="Export CSV" onPress={() => exportDataToFile(data)} />

      {data.map(([time, val]) => (
        <Text key={time} style={styles.entry}>
          {new Date(+time).toLocaleTimeString()} — {val.bpm} BPM ({val.zone})
        </Text>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  title: { fontSize: 24, fontWeight: "bold", textAlign: "center", marginBottom: 20 },
  stats: { flexDirection: "row", justifyContent: "space-around", marginBottom: 20 },
  statText: { fontSize: 16, fontWeight: "600" },
  entry: { fontSize: 16, marginVertical: 4 },
});
