// Sample: Full CRUD operations with Dataverse DataAPI
// Use as reference for pages that create, read, update, delete records

import React, { useEffect, useState } from "react";
import {
  Button, Input, Text, DataGrid, DataGridHeader, DataGridBody,
  DataGridRow, DataGridCell, DataGridHeaderCell, TableCellLayout, createTableColumn
} from "@fluentui/react-components";
import type {
  GeneratedComponentProps, account, ReadableTableRow, WritableTableRow, QueryTableOptions
} from "./RuntimeTypes";

const GeneratedComponent = ({ dataApi }: GeneratedComponentProps) => {
  const [accounts, setAccounts] = useState<ReadableTableRow<account>[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<ReadableTableRow<account> | null>(null);
  const [formData, setFormData] = useState<WritableTableRow<account>>({
    name: "",
    address1_city: "",
    telephone1: "",
  });

  const fetchAccounts = async () => {
    try {
      const query: QueryTableOptions<account> = {
        select: ["name", "address1_city", "telephone1", "accountid"],
        pageSize: 50,
        orderBy: "name asc",
      };
      const result = await dataApi.queryTable("account", query);
      setAccounts(result.rows);
    } catch (error) {
      console.error("Failed to fetch accounts:", error);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, [dataApi]);

  const handleInputChange = (field: keyof WritableTableRow<account>, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    try {
      if (selectedAccount) {
        await dataApi.updateRow("account", selectedAccount.accountid, formData);
      } else {
        await dataApi.createRow("account", formData);
      }
      await fetchAccounts();
      resetForm();
    } catch (error) {
      console.error("Failed to save:", error);
    }
  };

  const handleDelete = async () => {
    if (!selectedAccount) return;
    try {
      await dataApi.deleteRow("account", selectedAccount.accountid);
      await fetchAccounts();
      resetForm();
    } catch (error) {
      console.error("Failed to delete:", error);
    }
  };

  const resetForm = () => {
    setFormData({ name: "", address1_city: "", telephone1: "" });
    setSelectedAccount(null);
  };

  const handleRowSelect = (account: ReadableTableRow<account>) => {
    setSelectedAccount(account);
    setFormData({
      name: account.name || "",
      address1_city: account.address1_city || "",
      telephone1: account.telephone1 || "",
    });
  };

  const columns = [
    createTableColumn<ReadableTableRow<account>>({
      columnId: "name",
      renderHeaderCell: () => "Account name",
      renderCell: (item) => <TableCellLayout>{item.name}</TableCellLayout>,
    }),
    createTableColumn<ReadableTableRow<account>>({
      columnId: "address1_city",
      renderHeaderCell: () => "City",
      renderCell: (item) => <TableCellLayout>{item.address1_city}</TableCellLayout>,
    }),
    createTableColumn<ReadableTableRow<account>>({
      columnId: "telephone1",
      renderHeaderCell: () => "Phone",
      renderCell: (item) => <TableCellLayout>{item.telephone1}</TableCellLayout>,
    }),
  ];

  return (
    <div style={{ width: "100%", height: "100%", padding: 20, boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 16 }}>
      <Text size={600} weight="semibold" block>Account management</Text>

      {/* Form */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Input placeholder="Account name" value={formData.name || ""} onChange={(_, d) => handleInputChange("name", d.value)} aria-label="Account name" />
        <Input placeholder="City" value={formData.address1_city || ""} onChange={(_, d) => handleInputChange("address1_city", d.value)} aria-label="City" />
        <Input placeholder="Phone" value={formData.telephone1 || ""} onChange={(_, d) => handleInputChange("telephone1", d.value)} aria-label="Phone" />
        <Button appearance="primary" onClick={handleSave}>{selectedAccount ? "Update" : "Create"}</Button>
        {selectedAccount && <Button appearance="secondary" onClick={handleDelete}>Delete</Button>}
        {selectedAccount && <Button appearance="subtle" onClick={resetForm}>Cancel</Button>}
      </div>

      {/* Grid */}
      <div style={{ flex: 1, overflow: "auto" }}>
        <DataGrid items={accounts} columns={columns} sortable getRowId={i => i.accountid} focusMode="composite">
          <DataGridHeader>
            <DataGridRow>
              {({ renderHeaderCell }) => <DataGridHeaderCell>{renderHeaderCell()}</DataGridHeaderCell>}
            </DataGridRow>
          </DataGridHeader>
          <DataGridBody<ReadableTableRow<account>>>
            {({ item, rowId }) => (
              <DataGridRow<ReadableTableRow<account>>
                key={rowId}
                onClick={() => handleRowSelect(item)}
                style={{ cursor: "pointer" }}
              >
                {({ renderCell }) => <DataGridCell>{renderCell(item)}</DataGridCell>}
              </DataGridRow>
            )}
          </DataGridBody>
        </DataGrid>
      </div>
    </div>
  );
};

export default GeneratedComponent;
