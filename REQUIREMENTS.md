## Functional Requirements (by page)

### `/` (Home)

- View calendar with events (month/week/day)
- Click events to view details
- There is also a section where you can view events that happening today

### `/calendar`

- A calendar view of events, with ability to click on a specific event to view the card for the event
- The event card displays:
   - Event name
   - Location
      - address
      - A google maps widget showing where the event is located, with a button to view it on the google maps website
   - Capacity
      - Including how much of it full
   - Current signups
      - Including plus one signups
- A regular user can sign up (RSVP) to events
   - Can include plus one signups (and specify which are kids, which are adults)
- Admin can additionally edit the event
   - Including start/end times
   - description
   - location (will automatically update the google maps card)
   - capacity
   - delete the event

### `/events`

- Display all events, including descriptions
- Clicking on an event will bring up the same event card as in /calendar

### `/signup` and `/login`

- Register and log in using secure email otp authentication

### `/profile`

- View and update name, phone, and profile  of your own user
- Can delete your own user
- Can also toggle preferences for emaila and native notifications

### `/profile/:id`

- View a specific user's profile
- Create a report against a user for an inappropriate name, profile picture, or other
- Super admin is also able to ban or revoke bans of a user on this page

### `/admin/`

- Admin dashboard to manage events, users, merchandise, and orders


### `/admin/users`

- Allow Super admins to manage users
   - Change user information (name, emails, role)
- View all user information
   - Including banned and archived users
- View pending reports
   - For each report, the admin is able to either delete the report, or ban the user

### `/admin/events`

- Allows admin to view events and see archived ones

### `/admin/merchandise`

- Allow admins to manage items in merchandise
- The admin can change:
   - Item name
   - Price
   - Make sizes available or unavailable (like if XL is out of stock, but M is in stock)
   - Add item photos
   - Make the item visible or invisible (essentially an option to hide it from users if isn't currently sold)

### `/admin/orders`

- Allow admins to manage and view user orders
- There are two types of orders
   - PICKUP and SHIPPING
   - pickup orders are meant to be picked up at a certain event and need an associated event id
   - shipping orders are meant to be delivered and need to have a shipping address 
      - The admin can add a tracking number to the order once that is available
- Orders are initially unconfirmed when placed by user but can be marked as CONFIRMED, UNPAID, PAID, and DELIVERED by admins
- Admins can change the following field in an order
   - Order status, Order type
   - If shiiping order, the admin can additionally change shipping address and USPS tracking number
   - If pickup order, the admin can additionally change the pickup event id
- Fields that admin can view
   - Order date and time
   - order id
   - order status
   - order type
   - Name of who placed the order
   - by clicking an individual order, the admin additionally view
      - Contact information
      - Items in order, their price, as well as total cost
      - If pickup order
         - A card showing which event is associated with the order
      - If shipping order
         - Shipping address
         - USPS tracking number

### `/admin/analytics` (TODO)

- View system engagement data (RSVP counts, user activity, etc.)

### Additional background functionality
- Send email reminders for upcoming events to users who have enabled that preference
- Send native notifications for upcoming events to user users who have enabled that preference
- Reminder are sent at noon 3 and 7 days before the event

---
