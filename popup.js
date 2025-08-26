// --- Helper Functions ---
async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function scrapeCompanyName() {
  const h1 = document.querySelector('h1');
  return h1 ? h1.innerText.trim() : null;
}

// --- Main Logic ---
document.addEventListener('DOMContentLoaded', async () => {
  const statusDiv = document.getElementById('status');
  const companyNameDisplay = document.getElementById('companyNameDisplay');
  const contactedBtn = document.getElementById('contactedBtn');

  // 1. Get company name from the page
  const tab = await getCurrentTab();
  if (!tab.url || !tab.url.includes("linkedin.com/company/")) {
    statusDiv.textContent = 'Not a LinkedIn page';
    return;
  }

  const [result] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    function: scrapeCompanyName,
  });
  const companyName = result.result;

  if (!companyName) {
    statusDiv.textContent = 'Name not found';
    return;
  }

  companyNameDisplay.textContent = `Company: ${companyName}`;

  // 2. Load our list from Chrome's storage
  const data = await chrome.storage.local.get('companyList');
  let companyList = data.companyList || [];
  const companyListLower = companyList.map(name => name.toLowerCase());

  // 3. Check if the company is on the list
  if (companyListLower.includes(companyName.toLowerCase())) {
    statusDiv.textContent = 'PRESENT';
    statusDiv.className = 'present';
  } else {
    statusDiv.textContent = 'NEW COMPANY';
    statusDiv.className = 'new';
    contactedBtn.style.display = 'block'; // Show the button
  }

  // 4. "Mark as Contacted" button functionality
  contactedBtn.onclick = async () => {
    // Add the new company name to our list
    companyList.push(companyName);
    // Save the updated list back to storage
    await chrome.storage.local.set({ companyList: companyList });

    // Update the UI
    contactedBtn.textContent = 'Saved!';
    contactedBtn.disabled = true;
    statusDiv.textContent = 'PRESENT';
    statusDiv.className = 'present';
  };
});

// --- Import/Export Logic ---
const importBtn = document.getElementById('importBtn');
const exportBtn = document.getElementById('exportBtn');
const importSection = document.getElementById('importSection');
const saveImportBtn = document.getElementById('saveImportBtn');
const importData = document.getElementById('importData');

// Show the import text area when "Import" is clicked
importBtn.onclick = () => {
  importSection.style.display = 'block';
};

// Save the imported list to storage
saveImportBtn.onclick = async () => {
  try {
    const newList = JSON.parse(importData.value);
    if (Array.isArray(newList)) {
      await chrome.storage.local.set({ companyList: newList });
      alert('List imported successfully!');
      importSection.style.display = 'none';
      importData.value = '';
    } else {
      alert('Error: Input must be a valid JSON array (e.g., ["Company A", "Company B"])');
    }
  } catch (e) {
    alert('Invalid JSON format. Please check your text.');
  }
};

// Export the list from storage to a downloadable file
exportBtn.onclick = async () => {
  const data = await chrome.storage.local.get('companyList');
  const companyList = data.companyList || [];
  const blob = new Blob([JSON.stringify(companyList, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = 'companies.json';
  a.click();
  URL.revokeObjectURL(url);
};