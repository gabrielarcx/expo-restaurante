import { Card } from "@/components/Card";
import { OrderInterfaceGet } from "@/interfaces/OrderInterface";
import { supabase } from "@/services/supabase";
import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
  Button,
  Alert,
  TextInput,
  TouchableOpacity,
} from "react-native";
import { Picker } from "@react-native-picker/picker";

const ListComponent = () => {
  const [orders, setOrder] = useState<OrderInterfaceGet[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Estados dos filtros
  const [searchText, setSearchText] = useState("");
  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  const fetchOrder = async () => {
    try {
      const { data, error } = await supabase
        .from("Order")
        .select()
        .eq("finishOrder", false);

      if (error) throw error;

      setOrder(data as OrderInterfaceGet[]);
      setLoading(false);
      setRefreshing(false);
    } catch (error) {
      console.error("Erro ao buscar pedidos:", error);
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, []);

  // Filtrar e ordenar pedidos
  const filteredOrders = useMemo(() => {
    let filtered = [...orders];

    // Filtro por texto (nome do cliente)
    if (searchText.trim()) {
      filtered = filtered.filter((order) =>
        order.clientName.toLowerCase().includes(searchText.toLowerCase().trim())
      );
    }

    // Filtro por mesa
    if (selectedTable !== null) {
      filtered = filtered.filter((order) => order.tableNumber === selectedTable);
    }

    // Ordenação
    filtered.sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
    });

    return filtered;
  }, [orders, searchText, selectedTable, sortOrder]);

  // Obter mesas únicas dos pedidos
  const uniqueTables = useMemo(() => {
    const tables = new Set(orders.map((order) => order.tableNumber));
    return Array.from(tables).sort((a, b) => a - b);
  }, [orders]);

  const clearFilters = () => {
    setSearchText("");
    setSelectedTable(null);
    setSortOrder("newest");
  };

  const hasActiveFilters = searchText.trim() !== "" || selectedTable !== null || sortOrder !== "newest";

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Barra de Filtros */}
      <View style={styles.filtersContainer}>
        <Text style={styles.filtersTitle}>Filtros</Text>
        
        {/* Busca por nome */}
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por nome do cliente..."
          value={searchText}
          onChangeText={setSearchText}
          placeholderTextColor="#999"
        />

        {/* Filtro por mesa */}
        <View style={styles.pickerContainer}>
          <Text style={styles.pickerLabel}>Filtrar por mesa:</Text>
          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={selectedTable}
              onValueChange={(value) => setSelectedTable(value === "all" ? null : value)}
              style={styles.picker}
            >
              <Picker.Item label="Todas as mesas" value="all" />
              {uniqueTables.map((table) => (
                <Picker.Item key={table} label={`Mesa ${table}`} value={table} />
              ))}
            </Picker>
          </View>
        </View>

        {/* Ordenação */}
        <View style={styles.sortContainer}>
          <Text style={styles.pickerLabel}>Ordenar por:</Text>
          <View style={styles.sortButtons}>
            <TouchableOpacity
              style={[
                styles.sortButton,
                sortOrder === "newest" && styles.sortButtonActive,
              ]}
              onPress={() => setSortOrder("newest")}
            >
              <Text
                style={[
                  styles.sortButtonText,
                  sortOrder === "newest" && styles.sortButtonTextActive,
                ]}
              >
                Mais recente
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.sortButton,
                sortOrder === "oldest" && styles.sortButtonActive,
              ]}
              onPress={() => setSortOrder("oldest")}
            >
              <Text
                style={[
                  styles.sortButtonText,
                  sortOrder === "oldest" && styles.sortButtonTextActive,
                ]}
              >
                Mais antigo
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Botão limpar filtros */}
        {hasActiveFilters && (
          <TouchableOpacity style={styles.clearButton} onPress={clearFilters}>
            <Text style={styles.clearButtonText}>Limpar Filtros</Text>
          </TouchableOpacity>
        )}

        {/* Contador de resultados */}
        <Text style={styles.resultsCount}>
          {filteredOrders.length} {filteredOrders.length === 1 ? "pedido encontrado" : "pedidos encontrados"}
        </Text>
      </View>

      {/* Lista de pedidos */}
      {filteredOrders.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyText}>
            {hasActiveFilters
              ? "Nenhum pedido encontrado com os filtros aplicados"
              : "Nenhum pedido encontrado"}
          </Text>
          {hasActiveFilters && (
            <Button title="Limpar Filtros" onPress={clearFilters} color={"#FFA500"} />
          )}
          <Button title="Recarregar" onPress={fetchOrder} color={"#FFA500"} />
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchOrder();
              }}
            />
          }
          contentContainerStyle={styles.listContainer}
        >
          {filteredOrders.map((order, index) => (
            <Card key={order.id || index} order={order} />
          ))}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  filtersContainer: {
    backgroundColor: "#f5f5f5",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
  },
  filtersTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 16,
    color: "#333",
  },
  searchInput: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  pickerContainer: {
    marginBottom: 16,
  },
  pickerLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
    color: "#333",
  },
  pickerWrapper: {
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    overflow: "hidden",
  },
  picker: {
    height: 50,
  },
  sortContainer: {
    marginBottom: 16,
  },
  sortButtons: {
    flexDirection: "row",
  },
  sortButton: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    alignItems: "center",
    marginHorizontal: 4,
  },
  sortButtonActive: {
    backgroundColor: "#FFA500",
    borderColor: "#FFA500",
  },
  sortButtonText: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  sortButtonTextActive: {
    color: "#fff",
    fontWeight: "600",
  },
  clearButton: {
    backgroundColor: "#dc3545",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 12,
  },
  clearButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  resultsCount: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    fontStyle: "italic",
  },
  scrollView: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#fff",
  },
  emptyText: {
    fontSize: 18,
    color: "#666",
    marginBottom: 20,
    textAlign: "center",
  },
  listContainer: {
    padding: 16,
    backgroundColor: "#fff",
  },
  listItem: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
});

export default ListComponent;
