namespace StockTraderBackend.MarketData.Calendar
{
    public class DefaultMarketCalendarService : IMarketCalendarService
    {
        public bool IsTradingDay(DateTime date)
        {
            var day = date.DayOfWeek;
            return day != DayOfWeek.Saturday && day != DayOfWeek.Sunday;
        }

        public DateTime GetMostRecentTradingDay(DateTime date)
        {
            var cursor = date.Date;

            while (!IsTradingDay(cursor))
            {
                cursor = cursor.AddDays(-1);
            }

            return cursor;
        }

        public int CountTradingDaysBetweenExclusive(DateTime start, DateTime end)
        {
            var count = 0;
            var cursor = start.Date.AddDays(1);
            var endDate = end.Date;

            while (cursor < endDate)
            {
                if (IsTradingDay(cursor))
                {
                    count++;
                }

                cursor = cursor.AddDays(1);
            }

            return count;
        }
    }
}