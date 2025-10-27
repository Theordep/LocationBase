// App.js CORRIGIDO
import { useState, useEffect } from "react";
import { FlatList, StyleSheet, View, Alert } from "react-native";
import {
  Appbar,
  Button,
  List,
  PaperProvider,
  Switch,
  Text,
  MD3LightTheme as DefaultTheme,
} from "react-native-paper";
import myColors from "./assets/colors.json";
import myColorsDark from "./assets/colorsDark.json";

// Importar as novas libs
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import * as SQLite from "expo-sqlite"; // Este import está correto

// --- Configuração do Banco de Dados SQLite (API NOVA) ---
// Abre ou cria o banco de dados 'locations.db' usando a API SÍNCRONA
const db = SQLite.openDatabaseSync("locations.db");

// Função para inicializar o banco de dados (criar a tabela)
const setupDatabase = () => {
  // A nova API usa execSync para comandos que não retornam dados
  db.execSync(
    "CREATE TABLE IF NOT EXISTS locations (id INTEGER PRIMARY KEY AUTOINCREMENT, latitude REAL, longitude REAL);"
  );
};
// ---------------------------------------------

export default function App() {
  const [isSwitchOn, setIsSwitchOn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [locations, setLocations] = useState([]);

  const [theme, setTheme] = useState({
    ...DefaultTheme,
    myOwnProperty: true,
    colors: myColors.colors,
  });

  // --- Objetivo 1: AsyncStorage (Dark Mode) ---
  // (Nenhuma alteração necessária aqui)
  async function loadDarkMode() {
    try {
      const value = await AsyncStorage.getItem("@darkMode");
      if (value !== null) {
        setIsSwitchOn(JSON.parse(value));
      }
    } catch (e) {
      console.error("Failed to load dark mode.", e);
    }
  }

  async function onToggleSwitch() {
    const newValue = !isSwitchOn;
    setIsSwitchOn(newValue);
    try {
      await AsyncStorage.setItem("@darkMode", JSON.stringify(newValue));
    } catch (e) {
      console.error("Failed to save dark mode.", e);
    }
  }

  // --- Objetivo 2: Expo Location (Permissão e Captura) ---
  // (Pequena alteração: await no saveLocation)
  async function getLocation() {
    setIsLoading(true);

    let { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permissão negada",
        "Não é possível capturar a localização sem permissão."
      );
      setIsLoading(false);
      return;
    }

    try {
      let location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      // Salvar no banco de dados (SQLite) - agora é async
      await saveLocation(latitude, longitude); // Adicionado await
    } catch (error) {
      console.error("Failed to get location.", error);
      Alert.alert("Erro", "Não foi possível obter a localização.");
    } finally {
      setIsLoading(false);
    }
  }

  // --- Objetivo 3: Expo SQLite (Persistência da Localização) ---

  // Salva uma nova localização no banco de dados (API NOVA)
  // Precisa ser 'async' pois runAsync retorna Promise
  async function saveLocation(latitude, longitude) {
    try {
      // runAsync é usado para INSERT, UPDATE, DELETE
      await db.runAsync(
        "INSERT INTO locations (latitude, longitude) VALUES (?, ?);",
        [latitude, longitude]
      );
      
      console.log("Location saved!");
      await loadLocations(); // Recarrega a lista
    } catch (error) {
      console.error("Failed to save location.", error);
    }
  }

  // Carrega as localizações salvas no banco de dados (API NOVA)
  async function loadLocations() {
    try {
      // getAllAsync é usado para SELECT
      const allRows = await db.getAllAsync("SELECT * FROM locations ORDER BY id DESC;");
      // A nova API já retorna o array de objetos, não precisa de rows._array
      setLocations(allRows);
    } catch (error) {
      console.error("Failed to load locations.", error);
    }
  }

  // --- Hooks de Efeito (Lifecycle) ---

  useEffect(() => {
    setupDatabase(); 
    loadDarkMode(); 
    loadLocations(); 
  }, []); 

  useEffect(() => {
    if (isSwitchOn) {
      setTheme({ ...theme, colors: myColorsDark.colors });
    } else {
      setTheme({ ...theme, colors: myColors.colors });
    }
  }, [isSwitchOn]);

  // --- Renderização (Nenhuma alteração necessária) ---
  return (
    <PaperProvider theme={theme}>
      <Appbar.Header>
        <Appbar.Content title="My Location" />
      </Appbar.Header>
      <View
        style={[styles.container, { backgroundColor: theme.colors.background }]}
      >
        <View style={styles.containerDarkMode}>
          <Text>Dark Mode</Text>
          <Switch value={isSwitchOn} onValueChange={onToggleSwitch} />
        </View>
        <Button
          style={styles.containerButton}
          icon="map-marker"
          mode="contained"
          loading={isLoading}
          onPress={() => getLocation()}
        >
          Capturar localização
        </Button>

        <FlatList
          style={styles.containerList}
          data={locations}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <List.Item
              title={`Localização ${item.id}`}
              description={`Latitude: ${item.latitude.toFixed(
                6
              )} | Longitude: ${item.longitude.toFixed(6)}`}
              left={(props) => <List.Icon {...props} icon="map-marker-outline" />}
            ></List.Item>
          )}
          ListEmptyComponent={
            <Text style={styles.emptyListText}>
              Nenhuma localização salva.
            </Text>
          }
        />
      </View>
    </PaperProvider>
  );
}

// --- Estilos (Nenhuma alteração necessária) ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  containerDarkMode: {
    margin: 10,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  containerButton: {
    margin: 10,
  },
  containerList: {
    margin: 10,
    flex: 1,
  },
  emptyListText: {
    textAlign: "center",
    marginTop: 20,
    fontSize: 16,
  },
});