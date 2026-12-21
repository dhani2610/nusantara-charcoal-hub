"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { SearchableSelect } from "@/components/SearchableSelect";

interface AreaOption {
  id: string;
  name: string;
}

interface IndonesiaLocationSelectProps {
  province?: string;
  kabupaten: string;
  kecamatan: string;
  onChange: (val: { province: string; kabupaten: string; kecamatan: string }) => void;
  showProvince?: boolean;
  compact?: boolean;
  allowAll?: boolean;
}

export function IndonesiaLocationSelect({
  province = "Maluku Utara",
  kabupaten,
  kecamatan,
  onChange,
  showProvince = true,
  compact = false,
  allowAll = false,
}: IndonesiaLocationSelectProps) {
  const [provinces, setProvinces] = useState<AreaOption[]>([]);
  const [regencies, setRegencies] = useState<AreaOption[]>([]);
  const [districts, setDistricts] = useState<AreaOption[]>([]);

  const [selectedProvId, setSelectedProvId] = useState("");
  const [selectedRegId, setSelectedRegId] = useState("");

  useEffect(() => {
    apiFetch<AreaOption[]>("/api/regions/indonesia/provinces")
      .then((list) => {
        setProvinces(list || []);
        if (province) {
          const found = list.find(
            (p) => p.name.toLowerCase() === province.toLowerCase()
          );
          if (found) setSelectedProvId(found.id);
        }
      })
      .catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!selectedProvId) {
      setRegencies([]);
      setDistricts([]);
      return;
    }
    apiFetch<AreaOption[]>(`/api/regions/indonesia/regencies/${selectedProvId}`)
      .then((list) => {
        setRegencies(list || []);
        if (kabupaten) {
          const cleanKab = kabupaten.toLowerCase().replace(/^kabupaten\s+|^kota\s+/i, "");
          const found = list.find((r) =>
            r.name.toLowerCase().includes(cleanKab)
          );
          if (found) setSelectedRegId(found.id);
        }
      })
      .catch(() => setRegencies([]));
  }, [selectedProvId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!selectedRegId) {
      setDistricts([]);
      return;
    }
    apiFetch<AreaOption[]>(`/api/regions/indonesia/districts/${selectedRegId}`)
      .then((list) => setDistricts(list || []))
      .catch(() => setDistricts([]));
  }, [selectedRegId]);

  const normalizeRegencyName = (name: string) =>
    name.replace(/^Kabupaten\s+/i, "").trim();

  return (
    <>
      {showProvince && (
        <SearchableSelect
          compact={compact}
          value={selectedProvId}
          placeholder={allowAll ? "Semua Provinsi (38)" : "Pilih Provinsi..."}
          searchPlaceholder="Cari provinsi..."
          options={provinces.map((p) => ({ value: p.id, label: p.name }))}
          onChange={(id) => {
            setSelectedProvId(id);
            setSelectedRegId("");
            const found = provinces.find((p) => p.id === id);
            onChange({
              province: found ? found.name : "",
              kabupaten: "",
              kecamatan: "",
            });
          }}
        />
      )}

      <SearchableSelect
        compact={compact}
        value={selectedRegId}
        disabled={!selectedProvId && regencies.length === 0}
        placeholder={allowAll ? "Semua Kabupaten/Kota" : "Pilih Kabupaten/Kota..."}
        searchPlaceholder="Cari kabupaten/kota..."
        options={regencies.map((r) => ({ value: r.id, label: r.name }))}
        onChange={(id) => {
          setSelectedRegId(id);
          const found = regencies.find((r) => r.id === id);
          onChange({
            province:
              provinces.find((p) => p.id === selectedProvId)?.name || province,
            kabupaten: found ? normalizeRegencyName(found.name) : "",
            kecamatan: "",
          });
        }}
      />

      <SearchableSelect
        compact={compact}
        value={kecamatan}
        disabled={!selectedRegId && districts.length === 0}
        placeholder={allowAll ? "Semua Kecamatan" : "Pilih Kecamatan..."}
        searchPlaceholder="Cari kecamatan..."
        options={districts.map((d) => ({ value: d.name, label: d.name }))}
        onChange={(name) => {
          onChange({
            province:
              provinces.find((p) => p.id === selectedProvId)?.name || province,
            kabupaten:
              normalizeRegencyName(
                regencies.find((r) => r.id === selectedRegId)?.name || kabupaten
              ),
            kecamatan: name,
          });
        }}
      />
    </>
  );
}
