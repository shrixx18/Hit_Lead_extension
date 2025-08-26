// Function to get the company name from the LinkedIn page
async function getCompanyName(tab) {
  // This function will be executed on the webpage
  function scrapeCompanyName() {
    // LinkedIn's company name is usually in the first h1 element
    const h1 = document.querySelector('h1');
    return h1 ? h1.innerText.trim() : null;
  }

  const [result] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    function: scrapeCompanyName,
  });
  return result.result;
}

// Main logic to check the company name against our list
document.addEventListener('DOMContentLoaded', async () => {
  const statusDiv = document.getElementById('status');
  
  // 1. Fetch our list of companies from the JSON file
  const response = await fetch('companies.json');
  const existingCompanies = await response.json();
  const existingCompaniesLower = existingCompanies.map(name => name.toLowerCase());

  // 2. Get the current active tab to run our script
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (tab.url.includes("linkedin.com/company/")) {
    const companyName = await getCompanyName(tab);
    
    if (companyName) {
      // 3. Compare the company name with our list
      if (existingCompaniesLower.includes(companyName.toLowerCase())) {
        statusDiv.textContent = 'PRESENT';
        statusDiv.className = 'present';
      } else {
        statusDiv.textContent = 'NEW COMPANY';
        statusDiv.className = 'new';
      }
    } else {
      statusDiv.textContent = 'Name not found';
    }
  } else {
    statusDiv.textContent = 'Not a LinkedIn page';
  }
});