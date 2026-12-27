# techniques Specification

## Purpose

Werkzeuge fühlen sich verschieden an, weil jede Gruppe einen eigenen, einfachen Handgriff verlangt.

## Requirements

### Requirement: Passender Handgriff
Jedes Werkzeug MUST einen Handgriff haben: Bürste, Zahnseide, Kratzer, Zungenreiniger und Mundcreme werden gerieben, Zahnzange und Zieher geruckelt, Krone, Brücke und Ersatzzahn festgeklopft, die Spritze unter der Lupe ruhig im Kreis gehalten, alle übrigen drangehalten.

#### Scenario: Reiben
- **WHEN** die Bürste ohne Lupe am Zahn hin und her bewegt wird
- **THEN** geht es deutlich schneller voran als beim Stillhalten

#### Scenario: Ruckeln
- **WHEN** die Zahnzange am Zahn die Richtung wechselt
- **THEN** bringt jeder Wechsel einen Ruck Fortschritt

#### Scenario: Festklopfen
- **WHEN** die Krone mehrmals auf den Zahn getippt wird
- **THEN** bringt jedes Tippen einen Schub Fortschritt

#### Scenario: Ruhig halten
- **WHEN** die Spritze unter der Lupe den Kreis verlässt
- **THEN** ruht der Fortschritt, bis sie wieder im Kreis ist

### Requirement: Niemand bleibt stecken
Einfaches Dranhalten MUST bei jedem Werkzeug zum Ziel führen, wenn auch langsamer. Unter der Lupe SHALL die Werkzeugspitze dafür nach einer Weile immer weiter wachsen.

#### Scenario: Nur halten
- **WHEN** ein Kind die Bürste nur an den Zahn hält
- **THEN** wird der Schritt trotzdem fertig

### Requirement: Werkzeug bleibt am Zahn
Beim Reiben und Ruckeln MUST der begonnene Zahn auch dann behandelt werden, wenn die Spitze etwas darüber hinausfährt. Ein anderer Zahn, der dasselbe Werkzeug braucht, SHALL Vorrang haben.

#### Scenario: Weiter Schwung
- **WHEN** die Bürste beim Reiben über den Nachbarzahn schwingt
- **THEN** wird weiter der begonnene Zahn geputzt

### Requirement: Handgriff ansagen
Die Anleitung MUST den Handgriff nennen, sobald das richtige Werkzeug in der Hand ist.

#### Scenario: Bürste genommen
- **WHEN** die Bürste gebraucht wird und in der Hand ist
- **THEN** sagt die Anleitung, dass gerieben werden soll
