# Design

## Context

Bisher reagiert das Gesicht nur auf Werkzeuge. Ziehen mit bloßem Finger gibt es nur bei Lampen und Lätzchen.

## Goals / Non-Goals

**Goals:** ein Hindernis dauert wenige Sekunden und ist ohne Anleitung verständlich.

**Non-Goals:** mehrere Hindernisse gleichzeitig.

## Decisions

- **Hindernisse sind Tabelleneinträge** mit Greifzone, Ziehweg, Ablauf und passenden Figuren. Die Spaßfiguren ergänzen später eigene.
- **Der Kern rechnet mit dem Ziehweg**, nicht mit Zeigern. Die Eingabe meldet nur den Versatz seit dem Anfassen.
- **Der Finger auf dem Hindernis hat Vorrang vor dem Werkzeug**, außer beim langen Bart.

## Risks / Trade-offs

- [Zigarette in einem Kinderspiel] → sie ist ausdrücklich gewünscht, wird immer weggenommen und mit einem klaren Satz kommentiert.
