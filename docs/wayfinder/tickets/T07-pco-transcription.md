---
id: T07
title: "PCO price transcription"
type: task
status: closed
assignee: agent
blocked-by: []
---

## Question

ราคาตลาดเชียงใหม่จริงจากแหล่งทางการ มีอะไรบ้าง และแปลงเป็นข้อมูลที่ใช้ได้อย่างไร?

## Resolution

- แหล่ง: ข่าวตลาดรายสัปดาห์ สำนักงานพาณิชย์จังหวัดเชียงใหม่ ฉบับ **28 ส.ค. 2569**.
- ภาพต้นฉบับ: `data/raw/pco-2026-08-28.png`.
- แปลงเป็น `data/pco-2026-08-28.csv` จำนวน 40 รายการ: หมู 5, ไก่ 5, ไข่ 5, ผัก 25.
- ทุกแถวมี `price_min_thb`, `price_max_thb`, `price_mid_thb`, `unit`, `source_url`, `price_date`.
- ข้อจำกัด: ภาพเป็นราคาระดับจังหวัด ไม่ระบุชื่อตลาด/แผง. ใช้เป็น "ราคาอ้างอิงตลาด" ไม่ใช่ราคาร้านเดียว.

## Asset

- `data/pco-2026-08-28.csv`
