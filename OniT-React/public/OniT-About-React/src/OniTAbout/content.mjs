export const services=[
['Home repairs & maintenance','Tell us what needs fixing, from a leaking tap to a faulty socket. Choose a visit time and follow the repair in your bookings.','Plumbing repair','Track a sample visit',0],
['Installations & setup','Arrange an AC installation, a new water purifier or a security camera setup. Businesses can coordinate visits across multiple sites.','AC installation','Explore multi-site requests',1],
['After-sales & warranty support','Manufacturers can check warranty details, assign a technician and follow a case through to completion.','Appliance inspection','Try a warranty check',2],
['Appliance pickup & delivery','For appliances that need a service centre, coordinate collection and return in supported areas.','Appliance collection','See the professional’s view',3]]
export const roles=[
['home','Customers','Follow your repair from start to finish.','Pick a time that works for you. Once the visit is booked, see who’s coming and what happens next.','Choose a preferred professional','Track your service and request follow-up help','My booking'],
['biz','Businesses','Keep every location in view.','See which service requests still need attention across your offices, stores and customer sites.','Submit multiple requests in one file','Monitor tickets and invoices by location','Northgate Workspace'],
['factory','Manufacturers','See what a warranty covers.','Check product records before arranging a visit. When a purchase date is missing, the case needs a manual review.','Review coverage at the date of the request','Coordinate parts and technician assignments','Breezeline Appliances'],
['pro','Professionals','Choose when you take jobs.','Switch your availability and review incoming assignments that match your skills and service area.','Accept jobs and update their status','Keep track of completed work and earnings','My workday']]
export const images = ['repairs','installations','after-sales','pickup']
export const stages = ['Requested','Assigned','Accepted','In progress','Completed']
export const progress = ['Your booking is awaiting assignment.','Ajay Verma has been assigned.','Ajay Verma accepted the visit.','Ajay Verma has started work on your repair.','Visit complete. You can now rate the service.']
export const filters = ['All 48','Active 7','Resolved 38']
export const cases = [
 ['#OEM-401','Pending verification','BL-RO-UV7 · Purchase date missing. Request proof of purchase.'],
 ['#OEM-403','In warranty','BL-AC15-INV · Within the 12-month warranty period at the time of the request.'],
 ['#OEM-407','Out of warranty','BL-AC15-INV · The 12-month warranty period had ended before this request.']
]
export const cycle = (i, length) => (i + length) % length
