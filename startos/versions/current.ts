import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '2.15.4:1',
  releaseNotes: {
    en_US:
      "New: an optional network comparison on the dashboard. A Network share gauge shows your proxy's share of all Snowflake connections over the last 7 days and how it compares with an average proxy. It is off until you run Enable network comparison in Actions; it then downloads the Snowflake broker's public statistics once a day.",
    es_ES:
      'Nuevo: una comparación opcional con la red en el panel. Un indicador de cuota de red muestra la parte de todas las conexiones de Snowflake que atendió tu proxy en los últimos 7 días y cómo se compara con un proxy medio. Está desactivada hasta que ejecutes Activar la comparación con la red en Acciones; entonces descarga una vez al día las estadísticas públicas del broker de Snowflake.',
    de_DE:
      'Neu: ein optionaler Netzwerkvergleich im Dashboard. Eine Anzeige zum Netzwerkanteil zeigt den Anteil Ihres Proxys an allen Snowflake-Verbindungen der letzten 7 Tage und den Vergleich mit einem durchschnittlichen Proxy. Er ist aus, bis Sie unter Aktionen „Netzwerkvergleich aktivieren“ ausführen; dann werden einmal täglich die öffentlichen Statistiken des Snowflake-Brokers heruntergeladen.',
    pl_PL:
      'Nowość: opcjonalne porównanie z siecią w panelu. Wskaźnik udziału w sieci pokazuje udział Twojego proxy we wszystkich połączeniach Snowflake z ostatnich 7 dni i porównanie ze średnim proxy. Jest wyłączone, dopóki nie uruchomisz akcji Włącz porównanie z siecią; wtedy raz dziennie pobierane są publiczne statystyki brokera Snowflake.',
    fr_FR:
      "Nouveau : une comparaison facultative avec le réseau sur le tableau de bord. Une jauge de part du réseau montre la part de toutes les connexions Snowflake assurée par votre proxy sur les 7 derniers jours et la compare à un proxy moyen. Elle est désactivée tant que vous n'exécutez pas « Activer la comparaison avec le réseau » dans les Actions ; elle télécharge alors une fois par jour les statistiques publiques du broker Snowflake.",
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
