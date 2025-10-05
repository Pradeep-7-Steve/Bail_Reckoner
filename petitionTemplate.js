
module.exports = function generatePetition(ipcSection, caseName, isBailable, username) {
  return `
    BAIL PETITION

    Name: ${username}
    IPC Section: ${ipcSection}
    Case Type: ${caseName}
    Bailable: ${isBailable ? "Yes" : "No"}

    Honorable Court,

    I, ${username}, humbly request for bail under IPC Section ${ipcSection} (${caseName}). 
    The case is considered ${isBailable ? "bailable" : "non-bailable"} as per records.

    Yours sincerely,
    ${username}
  `;
};
