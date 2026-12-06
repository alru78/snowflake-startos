import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '2.15.4:1',
  releaseNotes: {
    en_US:
      "New on the dashboard: a Ports in use gauge showing how many of the proxy's 250 UDP ports are bound right now, and a Network share gauge. It shows your proxy's share of all Snowflake client connections over the last 7 days and how it compares with the average over all proxy IPs the broker sees, most of them short-lived browser proxies. For it, the service downloads the Snowflake broker's public statistics once a day.",
    es_ES:
      'Novedades en el panel: un indicador de puertos en uso que muestra cuántos de los 250 puertos UDP del proxy están ocupados ahora, y un indicador de cuota de red. Muestra la parte de todas las conexiones de clientes de Snowflake que atendió tu proxy en los últimos 7 días y cómo se compara con la media de todas las IP de proxy que ve el broker, la mayoría proxies de navegador de corta duración. Para ello, el servicio descarga una vez al día las estadísticas públicas del broker de Snowflake.',
    de_DE:
      'Neu im Dashboard: eine Anzeige der belegten Ports, die zeigt, wie viele der 250 UDP-Ports des Proxys gerade gebunden sind, und eine Anzeige zum Netzwerkanteil. Sie zeigt den Anteil Ihres Proxys an allen Snowflake-Clientverbindungen der letzten 7 Tage und den Vergleich mit dem Durchschnitt über alle Proxy-IPs, die der Broker sieht – meist kurzlebige Browser-Proxys. Dafür lädt der Dienst einmal täglich die öffentlichen Statistiken des Snowflake-Brokers herunter.',
    pl_PL:
      'Nowości w panelu: wskaźnik zajętych portów, pokazujący, ile z 250 portów UDP proxy jest teraz zajętych, oraz wskaźnik udziału w sieci. Pokazuje udział Twojego proxy we wszystkich połączeniach klientów Snowflake z ostatnich 7 dni i porównanie ze średnią ze wszystkich adresów IP proxy widzianych przez broker, w większości krótkotrwałych proxy przeglądarkowych. W tym celu usługa raz dziennie pobiera publiczne statystyki brokera Snowflake.',
    fr_FR:
      'Nouveau sur le tableau de bord : une jauge des ports utilisés indiquant combien des 250 ports UDP du proxy sont occupés en ce moment, et une jauge de part du réseau. Elle montre la part de toutes les connexions de clients Snowflake assurée par votre proxy sur les 7 derniers jours et la compare à la moyenne de toutes les IP de proxy vues par le broker, pour la plupart des proxys de navigateur éphémères. Pour cela, le service télécharge une fois par jour les statistiques publiques du broker Snowflake.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
